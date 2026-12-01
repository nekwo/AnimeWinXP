export const RESEARCH_REPO =
  import.meta.env.VITE_RESEARCH_REPO || 'nekwo/research';

export const RESEARCH_BRANCH = import.meta.env.VITE_RESEARCH_BRANCH || 'main';

export const RESEARCH_BASE_PATH = (
  import.meta.env.VITE_RESEARCH_PATH || ''
).replace(/^\/+|\/+$/g, '');

export const RESEARCH_RAW_BASE_URL = `https://raw.githubusercontent.com/${RESEARCH_REPO}/${RESEARCH_BRANCH}${
  RESEARCH_BASE_PATH ? `/${RESEARCH_BASE_PATH}` : ''
}`;

export const RESEARCH_TREE_API_URL = `https://api.github.com/repos/${RESEARCH_REPO}/git/trees/${RESEARCH_BRANCH}?recursive=1`;

export const RESEARCH_GITHUB_WEB_URL = `https://github.com/${RESEARCH_REPO}/tree/${RESEARCH_BRANCH}${
  RESEARCH_BASE_PATH ? `/${RESEARCH_BASE_PATH}` : ''
}`;
