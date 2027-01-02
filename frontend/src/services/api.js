const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const payload = await res.json();
      message = payload.error || message;
      if (Array.isArray(payload.details) && payload.details.length > 0) {
        message = `${message}: ${payload.details.join(' ')}`;
      }
    } catch {
      // ignore non-json body
    }
    throw new Error(message);
  }

  return res.json();
}

export const api = {
  health() {
    return request('/api/health');
  },
  listTemplates() {
    return request('/api/templates');
  },
  listPapers(params = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.format && params.format !== 'all') query.set('format', params.format);
    const qs = query.toString();
    return request(`/api/papers${qs ? `?${qs}` : ''}`);
  },
  getPaperStats() {
    return request('/api/papers/stats');
  },
  getPaper(id) {
    return request(`/api/papers/${id}`);
  },
  createPaper(payload) {
    return request('/api/papers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updatePaper(id, payload) {
    return request(`/api/papers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deletePaper(id) {
    return request(`/api/papers/${id}`, {
      method: 'DELETE',
    });
  },
  generatePaper(payload) {
    return request('/api/papers/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  regenerateSection(paperId, sectionId, instruction = '') {
    return request(`/api/papers/${paperId}/sections/${sectionId}/regenerate`, {
      method: 'POST',
      body: JSON.stringify({ instruction }),
    });
  },
  suggestReferences(paperId, count = 3) {
    return request(`/api/papers/${paperId}/references/suggest`, {
      method: 'POST',
      body: JSON.stringify({ count }),
    });
  },
  exportPaper(paperId, format = 'markdown') {
    return request(`/api/papers/${paperId}/export?format=${encodeURIComponent(format)}`);
  },
  checkPlagiarism(payload) {
    return request('/api/plagiarism/check', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  listPlagiarismReports(params = {}) {
    const query = new URLSearchParams();
    if (params.paperId) query.set('paperId', params.paperId);
    if (params.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request(`/api/plagiarism/reports${qs ? `?${qs}` : ''}`);
  },
  getPlagiarismReport(id) {
    return request(`/api/plagiarism/reports/${id}`);
  },
  deletePlagiarismReport(id) {
    return request(`/api/plagiarism/reports/${id}`, {
      method: 'DELETE',
    });
  },
  exportPlagiarismReport(id, format = 'markdown') {
    return request(`/api/plagiarism/reports/${id}/export?format=${encodeURIComponent(format)}`);
  },
};
