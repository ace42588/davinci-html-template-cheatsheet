// Inputs: selection, items, userId, requestId
// Output: valid (boolean), payload (object: the request body to POST)
module.exports = a = async ({ params }) => {
  const { selection, userId, requestId } = params;
  const items = typeof params.items === 'string' ? JSON.parse(params.items) : params.items || [];

  // Accept a JSON array of IDs, a real array, or a single ID.
  let ids = selection;
  if (typeof ids === 'string') {
    try { ids = JSON.parse(ids); } catch (e) { /* a plain ID */ }
  }
  if (!Array.isArray(ids)) ids = selection ? [selection] : [];
  ids = [...new Set(ids.map(String))];

  // Never trust the page: only accept IDs that were offered to this user.
  const offered = new Map(items.map((item) => [String(item.id), item]));
  const valid = Boolean(userId && requestId) && ids.length > 0 && ids.every((id) => offered.has(id));
  if (!valid) return { valid: false, payload: { events: [] } };

  const occurredAt = new Date().toISOString();
  return {
    valid: true,
    payload: {
      events: ids.map((id) => ({
        id: `${requestId}:${id}`, // same ID if this request is retried
        type: 'project.selected',
        occurredAt,
        subject: { id: userId },
        resource: { id, name: offered.get(id).name }
      }))
    }
  };
};
