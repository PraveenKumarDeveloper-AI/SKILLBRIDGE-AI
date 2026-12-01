import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const n8nWebhookUrl = Deno.env.get('N8N_WEBHOOK_URL');
    const n8nSecret = Deno.env.get('N8N_WEBHOOK_SECRET') || '';
    const n8nHeaderName = Deno.env.get('N8N_WEBHOOK_HEADER_NAME') || 'x-webhook-secret';

    if (!n8nWebhookUrl) {
      return new Response(
        JSON.stringify({ ok: false, error: 'N8N_WEBHOOK_URL secret is not configured in Supabase.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();

    if (body.event_type !== 'assessment.completed') {
      return new Response(
        JSON.stringify({ ok: false, error: 'Unsupported event_type. Expected assessment.completed.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify assessment is genuinely completed and belongs to the signed-in student
    const { data: assessment, error: assErr } = await supabase
      .from('assessments')
      .select('id, status, student_id')
      .eq('id', body.assessment_id)
      .eq('student_id', user.id)
      .single();

    if (assErr || !assessment || assessment.status !== 'completed') {
      return new Response(
        JSON.stringify({ ok: false, error: 'Assessment is not completed or access denied.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: tgConn } = await supabase
      .from('telegram_connections')
      .select('telegram_chat_id, is_verified, notifications_enabled')
      .eq('student_id', user.id)
      .single();

    if (!tgConn || !tgConn.is_verified || !tgConn.notifications_enabled || !tgConn.telegram_chat_id) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'Verified Telegram connection with notifications enabled is required.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const forwardPayload = {
      event_type: 'assessment.completed',
      event_id: body.event_id || `assessment-${assessment.id}`,
      student_id: user.id,
      student_name: body.student_name,
      register_number: body.register_number,
      verified_telegram_chat_id: String(tgConn.telegram_chat_id),
      overall_score: body.overall_score,
      technical_score: body.technical_score,
      non_technical_score: body.non_technical_score,
      strengths: Array.isArray(body.strengths) ? body.strengths : [],
      skill_gaps: Array.isArray(body.skill_gaps) ? body.skill_gaps : [],
      recommended_courses: Array.isArray(body.recommended_courses) ? body.recommended_courses : [],
      learning_roadmap: Array.isArray(body.learning_roadmap) ? body.learning_roadmap : [],
      report_url: body.report_url,
    };

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (n8nSecret) {
      headers[n8nHeaderName] = n8nSecret;
    }

    const n8nRes = await fetch(n8nWebhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(forwardPayload),
    });

    const n8nData = await n8nRes.json().catch(() => ({}));
    if (!n8nRes.ok) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: `n8n webhook error (${n8nRes.status}): ${JSON.stringify(n8nData)}`,
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ ok: true, n8n: n8nData }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Internal error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
