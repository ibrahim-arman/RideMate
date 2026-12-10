import { supabase, supabaseConfigured } from './supabase';

const TABLE_BY_TYPE = {
  offers: 'ride_offers',
  requests: 'ride_requests',
};

function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const message = String(error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    message.includes('does not exist') ||
    message.includes('could not find the table') ||
    error.status === 404
  );
}

/**
 * Fetch public ride offers or requests without throwing.
 * Returns an empty list whenever Supabase is unconfigured or ride tables do not exist yet.
 *
 * @param {'offers' | 'requests'} type
 * @returns {Promise<{ items: Array<Record<string, any>>, configured: boolean, error: string | null }>}
 */
export async function fetchRideListings(type) {
  if (!supabaseConfigured || !supabase) {
    return { items: [], configured: false, error: null };
  }

  const tableName = TABLE_BY_TYPE[type];
  if (!tableName) {
    return { items: [], configured: true, error: null };
  }

  try {
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      if (isMissingTableError(error)) {
        return { items: [], configured: true, error: null };
      }
      return {
        items: [],
        configured: true,
        error: error.message || 'Unable to load ride listings right now.',
      };
    }

    return {
      items: Array.isArray(data) ? data : [],
      configured: true,
      error: null,
    };
  } catch (err) {
    if (isMissingTableError(err)) {
      return { items: [], configured: true, error: null };
    }
    return {
      items: [],
      configured: true,
      error: err?.message || 'Unable to load ride listings right now.',
    };
  }
}
