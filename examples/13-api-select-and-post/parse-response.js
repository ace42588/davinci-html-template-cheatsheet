// Input: response (the API's response body)
// Output: items (array), count (number)
module.exports = a = async ({ params }) => {
  const body = typeof params.response === 'string'
    ? JSON.parse(params.response)
    : params.response || {};

  const items = new Map(); // keyed by ID, so an entity in two teams appears once

  for (const user of body.results || []) {
    for (const team of user.teams || []) {
      for (const project of team.projects || []) {
        if (project.status !== 'active' || items.has(project.projectId)) continue;
        items.set(project.projectId, {
          id: project.projectId,
          name: project.name,
          description: project.description,
          group: team.name
        });
      }
    }
  }

  return { items: [...items.values()], count: items.size };
};
