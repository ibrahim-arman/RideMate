import { supabase, supabaseConfigured } from './supabase';
import { isMissingTableError } from './rides';

export const VERIFICATION_BUCKET = 'verification-documents';
const MAX_VERIFICATION_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

function sanitizeFilename(name) {
  return String(name || 'document')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 80);
}

/**
 * Fetch the signed-in student's verification requests.
 */
export async function fetchVerificationRequests(userId) {
  if (!supabaseConfigured || !supabase || !userId) {
    return { items: [], error: null };
  }

  const { data, error } = await supabase
    .from('student_verification_requests')
    .select('*')
    .eq('student_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableError(error)) return { items: [], error: null };
    return { items: [], error: error.message };
  }

  return { items: Array.isArray(data) ? data : [], error: null };
}

/**
 * Upload a verification document to private Supabase Storage and insert a verification request.
 */
export async function submitVerificationRequest({ userId, campusEmail, file }) {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.local.');
  }

  const normalizedEmail = campusEmail?.trim();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('Enter a valid campus email address.');
  }
  if (!file) {
    throw new Error('Select a student ID image or PDF document to upload.');
  }
  if (file.size > MAX_VERIFICATION_BYTES) {
    throw new Error('File must be 5 MB or smaller.');
  }
  if (file.type && !ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Accepted file types: JPG, PNG, WEBP, or PDF.');
  }

  const objectPath = `${userId}/${Date.now()}-${sanitizeFilename(file.name)}`;

  const { error: uploadError } = await supabase.storage
    .from(VERIFICATION_BUCKET)
    .upload(objectPath, file, {
      contentType: file.type || undefined,
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data, error: insertError } = await supabase
    .from('student_verification_requests')
    .insert({
      student_id: userId,
      campus_email: normalizedEmail,
      document_path: objectPath,
      status: 'pending',
    })
    .select('*')
    .single();

  if (insertError) {
    // Clean up orphaned file if the database row fails to insert.
    await supabase.storage.from(VERIFICATION_BUCKET).remove([objectPath]).catch(() => {});
    throw insertError;
  }

  return data;
}

/**
 * Create a short-lived private signed URL (60s) for viewing one's own verification document.
 */
export async function createVerificationSignedUrl(documentPath) {
  if (!supabaseConfigured || !supabase || !documentPath) {
    throw new Error('Unable to generate document preview URL.');
  }

  const { data, error } = await supabase.storage
    .from(VERIFICATION_BUCKET)
    .createSignedUrl(documentPath, 60);

  if (error) throw error;
  return data.signedUrl;
}

/**
 * Fetch messages in a matched conversation.
 */
export async function fetchConversationMessages(conversationId) {
  if (!supabaseConfigured || !supabase || !conversationId) {
    return { items: [], error: null };
  }

  const { data, error } = await supabase
    .from('conversation_messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (error) {
    if (isMissingTableError(error)) return { items: [], error: null };
    return { items: [], error: error.message };
  }

  return { items: Array.isArray(data) ? data : [], error: null };
}

/**
 * Send a message in an active matched conversation.
 */
export async function sendConversationMessage({ conversationId, senderId, body }) {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.local.');
  }

  const trimmed = body?.trim();
  if (!trimmed) {
    throw new Error('Enter a message before sending.');
  }

  const { data, error } = await supabase
    .from('conversation_messages')
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      body: trimmed,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

/**
 * Subscribe to real-time inserts on conversation_messages for a conversation.
 */
export function subscribeToConversationMessages(conversationId, onMessage) {
  if (!supabaseConfigured || !supabase || !conversationId) {
    return () => {};
  }

  const channel = supabase
    .channel(`conversation-${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'conversation_messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        if (payload?.new) onMessage(payload.new);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Fetch safety reports filed by the signed-in user.
 */
export async function fetchMySafetyReports(userId) {
  if (!supabaseConfigured || !supabase || !userId) {
    return { items: [], error: null };
  }

  const { data, error } = await supabase
    .from('safety_reports')
    .select('*')
    .eq('reporter_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableError(error)) return { items: [], error: null };
    return { items: [], error: error.message };
  }

  return { items: Array.isArray(data) ? data : [], error: null };
}

/**
 * Submit a safety report linked to a student and optionally a ride offer, match, or conversation.
 */
export async function submitSafetyReport({
  reporterId,
  reportedStudentId,
  offerId = null,
  matchId = null,
  conversationId = null,
  reason,
  details,
}) {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.local.');
  }

  if (!reportedStudentId || reportedStudentId === reporterId) {
    throw new Error('Select another student or ride to report.');
  }

  const trimmedReason = reason?.trim() || '';
  if (trimmedReason.length < 3 || trimmedReason.length > 120) {
    throw new Error('Reason must be between 3 and 120 characters.');
  }

  const { data, error } = await supabase
    .from('safety_reports')
    .insert({
      reporter_id: reporterId,
      reported_student_id: reportedStudentId,
      offer_id: offerId || null,
      match_id: matchId || null,
      conversation_id: conversationId || null,
      reason: trimmedReason,
      details: details?.trim() ? details.trim() : null,
      status: 'open',
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}
