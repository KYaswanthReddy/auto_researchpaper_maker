export function createTemplateController(dataStore) {
  return {
    async list(_req, res, next) {
      try {
        const templates = await dataStore.listTemplates();
        res.json({ templates, count: templates.length });
      } catch (err) {
        next(err);
      }
    },
  };
}
