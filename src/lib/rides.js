import { supabase, supabaseConfigured } from './supabase';

const TABLE_BY_TYPE = {
  offers: 'ride_offers',
  requests: 'ride_requests',
};

const OWNER_COLUMN_BY_TYPE = {
  offers: 'driver_id',
  requests: 'rider_id',
};

export function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const message = String(error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    code === 'PGRST202' ||
    message.includes('does not exist') ||
    message.includes('could not find the table') ||
    message.includes('could not find the function') ||
    error.status === 404
  );
}

function getDateRangeIso(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  if (!year || !month || !day) return null;
  const start = new Date(year, month - 1, day, 0, 0, 0, 0);
  const end = new Date(year, month - 1, day + 1, 0, 0, 0, 0);
  return { start: start.toISOString(), end: end.toISOString() };
}

/**
 * Fetch safe public profile cards (full_name, department, role, bio, verification_status)
 * via RPC so university_email is never exposed publicly.
 *
 * @param {string[]} userIds
 * @returns {Promise<Record<string, any>>}
 */
export async function fetchPublicProfiles(userIds) {
  if (!supabaseConfigured || !supabase) return {};
  const uniqueIds = Array.from(new Set((userIds || []).filter(Boolean)));
  if (uniqueIds.length === 0) return {};

  try {
    const { data, error } = await supabase.rpc('get_public_profiles', {
      p_user_ids: uniqueIds,
    });

    if (error || !Array.isArray(data)) return {};

    const map = {};
    for (const profile of data) {
      map[profile.id] = profile;
    }
    return map;
  } catch {
    return {};
  }
}

/**
 * Fetch public active ride offers or requests with optional origin, destination, and date filters.
 * Returns a safe empty state whenever Supabase is unconfigured or ride tables do not exist yet.
 *
 * @param {'offers' | 'requests'} type
 * @param {{ origin?: string, destination?: string, date?: string }} [filters]
 * @returns {Promise<{ items: Array<Record<string, any>>, configured: boolean, error: string | null }>}
 */
export async function fetchRideListings(type, filters = {}) {
  if (!supabaseConfigured || !supabase) {
    return { items: [], configured: false, error: null };
  }

  const tableName = TABLE_BY_TYPE[type];
  if (!tableName) {
    return { items: [], configured: true, error: null };
  }

  try {
    let query = supabase
      .from(tableName)
      .select('*')
      .eq('status', 'open')
      .order('departure_time', { ascending: true })
      .limit(60);

    const origin = filters.origin?.trim();
    const destination = filters.destination?.trim();
    const date = filters.date?.trim();

    if (origin) {
      query = query.ilike('origin', `%${origin}%`);
    }
    if (destination) {
      query = query.ilike('destination', `%${destination}%`);
    }
    if (date) {
      const range = getDateRangeIso(date);
      if (range) {
        query = query.gte('departure_time', range.start).lt('departure_time', range.end);
      }
    }

    const { data, error } = await query;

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

    const rows = Array.isArray(data) ? data : [];
    const ownerCol = OWNER_COLUMN_BY_TYPE[type];
    const profilesById = await fetchPublicProfiles(rows.map((row) => row[ownerCol]));

    const items = rows.map((row) => ({
      ...row,
      author_profile: profilesById[row[ownerCol]] || null,
    }));

    return {
      items,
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

/**
 * Create a ride offer as the signed-in driver.
 */
export async function createRideOffer({ driverId, origin, destination, departureTime, seatsTotal, notes, genderRestriction = 'any' }) {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.local.');
  }

  const seats = Number(seatsTotal);
  const { data, error } = await supabase
    .from('ride_offers')
    .insert({
      driver_id: driverId,
      origin: origin.trim(),
      destination: destination.trim(),
      departure_time: new Date(departureTime).toISOString(),
      seats_total: seats,
      seats_available: seats,
      status: 'open',
      notes: notes?.trim() ? notes.trim() : null,
      gender_restriction: genderRestriction,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

/**
 * Create a ride request as the signed-in rider.
 */
export async function createRideRequest({ riderId, origin, destination, departureTime, seatsNeeded, notes, genderRestriction = 'any' }) {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.local.');
  }

  const seats = Number(seatsNeeded);
  const { data, error } = await supabase
    .from('ride_requests')
    .insert({
      rider_id: riderId,
      origin: origin.trim(),
      destination: destination.trim(),
      departure_time: new Date(departureTime).toISOString(),
      seats_needed: seats,
      status: 'open',
      notes: notes?.trim() ? notes.trim() : null,
      gender_restriction: genderRestriction,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

/**
 * Cancel a user's own ride offer or ride request.
 */
export async function cancelRideListing(type, listingId) {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.local.');
  }

  const tableName = TABLE_BY_TYPE[type];
  if (!tableName) throw new Error('Invalid listing type.');

  const { data, error } = await supabase
    .from(tableName)
    .update({ status: 'cancelled' })
    .eq('id', listingId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

/**
 * Fetch the signed-in user's own ride offers.
 */
export async function fetchMyRideOffers(userId) {
  if (!supabaseConfigured || !supabase || !userId) {
    return { items: [], error: null };
  }

  const { data, error } = await supabase
    .from('ride_offers')
    .select('*')
    .eq('driver_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableError(error)) return { items: [], error: null };
    return { items: [], error: error.message };
  }

  return { items: Array.isArray(data) ? data : [], error: null };
}

/**
 * Fetch the signed-in user's own ride requests.
 */
export async function fetchMyRideRequests(userId) {
  if (!supabaseConfigured || !supabase || !userId) {
    return { items: [], error: null };
  }

  const { data, error } = await supabase
    .from('ride_requests')
    .select('*')
    .eq('rider_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableError(error)) return { items: [], error: null };
    return { items: [], error: error.message };
  }

  return { items: Array.isArray(data) ? data : [], error: null };
}

/** Fetch driver offers for the user's requests and offers made by the user. */
export async function fetchMyRideRequestOffers(userId, requestIds = []) {
  if (!supabaseConfigured || !supabase || !userId) {
    return { received: [], sent: [], error: null };
  }

  try {
    const [receivedRes, sentRes] = await Promise.all([
      requestIds.length
        ? supabase
            .from('ride_request_offers')
            .select('*')
            .in('request_id', requestIds)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      supabase
        .from('ride_request_offers')
        .select('*, request:ride_requests(id, rider_id, origin, destination, departure_time)')
        .eq('driver_id', userId)
        .order('created_at', { ascending: false }),
    ]);

    const error = receivedRes.error || sentRes.error;
    if (error) {
      if (isMissingTableError(error)) return { received: [], sent: [], error: null };
      return { received: [], sent: [], error: error.message };
    }

    const received = Array.isArray(receivedRes.data) ? receivedRes.data : [];
    const sent = Array.isArray(sentRes.data) ? sentRes.data : [];
    const profileIds = [...received.map((offer) => offer.driver_id), ...sent.map((offer) => offer.request?.rider_id)].filter(Boolean);
    const profiles = await fetchPublicProfiles(profileIds);
    return {
      received: received.map((offer) => ({ ...offer, driver_profile: profiles[offer.driver_id] || null })),
      sent: sent.map((offer) => ({ ...offer, rider_profile: profiles[offer.request?.rider_id] || null })),
      error: null,
    };
  } catch (err) {
    if (isMissingTableError(err)) return { received: [], sent: [], error: null };
    return { received: [], sent: [], error: err?.message || 'Unable to load driver offers.' };
  }
}

export async function offerToDrive({ requestId, driverId, message = null }) {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.local.');
  }
  const { data, error } = await supabase
    .from('ride_request_offers')
    .insert({ request_id: requestId, driver_id: driverId, message, status: 'pending' })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function updateRideRequestOfferStatus(offerId, status) {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.local.');
  }
  const { data, error } = await supabase
    .from('ride_request_offers')
    .update({ status })
    .eq('id', offerId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

/**
 * Request seats on a ride offer.
 */
export async function requestRideSeat({ offerId, riderId, driverId, seatsRequested = 1 }) {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.local.');
  }

  const { data, error } = await supabase
    .from('ride_matches')
    .insert({
      offer_id: offerId,
      rider_id: riderId,
      driver_id: driverId,
      seats_requested: Number(seatsRequested),
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

/**
 * Fetch all incoming and outgoing ride matches for the signed-in user,
 * enriched with the associated offer, conversation, and counterpart display profile.
 */
export async function fetchMyMatches(userId) {
  if (!supabaseConfigured || !supabase || !userId) {
    return { items: [], error: null };
  }

  const { data, error } = await supabase
    .from('ride_matches')
    .select(`
      *,
      offer:ride_offers (
        id,
        origin,
        destination,
        departure_time,
        seats_total,
        seats_available,
        status,
        notes
      ),
      conversation:conversations (
        id,
        created_at
      )
    `)
    .or(`rider_id.eq.${userId},driver_id.eq.${userId}`)
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableError(error)) return { items: [], error: null };
    return { items: [], error: error.message };
  }

  const rows = Array.isArray(data) ? data : [];
  const otherIds = rows.map((row) => (row.driver_id === userId ? row.rider_id : row.driver_id));
  const profilesById = await fetchPublicProfiles(otherIds);

  const items = rows.map((row) => {
    const counterpartId = row.driver_id === userId ? row.rider_id : row.driver_id;
    const conv = Array.isArray(row.conversation) ? row.conversation[0] || null : row.conversation || null;
    return {
      ...row,
      conversation: conv,
      direction: row.driver_id === userId ? 'incoming' : 'outgoing',
      counterpart_id: counterpartId,
      counterpart_profile: profilesById[counterpartId] || null,
    };
  });

  return { items, error: null };
}

/**
 * Transition a ride match status ('accepted', 'declined', 'cancelled', 'completed').
 * Seat availability and permissions are enforced server-side by Postgres triggers and RLS.
 */
export async function updateMatchStatus(matchId, nextStatus) {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.local.');
  }

  const { data, error } = await supabase
    .from('ride_matches')
    .update({ status: nextStatus })
    .eq('id', matchId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

/**
 * Fetch the signed-in user's own student profile row.
 */
export async function fetchMyProfile(userId) {
  if (!supabaseConfigured || !supabase || !userId) {
    return { profile: null, error: null };
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    if (isMissingTableError(error)) return { profile: null, error: null };
    return { profile: null, error: error.message };
  }

  return { profile: data || null, error: null };
}

/**
 * Save or create the signed-in user's own profile (excluding verification_status,
 * which is protected server-side).
 */
export async function saveMyProfile({ id, fullName, universityEmail, department, role, bio, gender, nicNumber }) {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.local.');
  }

  const payload = {
    id,
    full_name: fullName.trim(),
    university_email: universityEmail?.trim() || null,
    department: department.trim(),
    role,
    bio: bio.trim(),
    gender: gender || null,
    nic_number: nicNumber?.trim() || null,
  };

  const { data, error } = await supabase
    .from('profiles')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}
