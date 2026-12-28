const DAY_MS = 86_400_000;
const QUERY = `query($login: String!) {
  user(login: $login) {
    createdAt
    followers { totalCount }
    contributionsCollection { contributionCalendar { totalContributions } }
    repositories(privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false, first: 100) { nodes { stargazerCount } }
  }
}`;

const anniversary = (created, years) => {
  const date = new Date(created);
  date.setUTCFullYear(date.getUTCFullYear() + years);
  return date;
};

/** One level per full year on GitHub; XP is the progress towards the next anniversary. */
export function levelFrom(createdAt, now = new Date()) {
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime()) || created > now) throw new Error(`Invalid createdAt: ${createdAt}`);
  const elapsed = now.getUTCFullYear() - created.getUTCFullYear();
  const level = anniversary(created, elapsed) > now ? elapsed - 1 : elapsed;
  const start = anniversary(created, level);
  const next = anniversary(created, level + 1);
  return { level, progress: (now - start) / (next - start), daysLeft: Math.ceil((next - now) / DAY_MS) };
}

async function requestJson(url, options, fetchImpl) {
  const response = await fetchImpl(url, options);
  if (!response.ok) throw new Error(`GitHub API ${response.status} for ${url}`);
  return response.json();
}

export async function fetchPlayer(login, token, { fetchImpl = fetch, now = new Date() } = {}) {
  if (!token) throw new Error('GITHUB_TOKEN is required');
  const headers = { authorization: `Bearer ${token}`, 'user-agent': 'pixel-rpg-profile' };
  const search = encodeURIComponent(`author:${login} type:pr is:public`);
  const [graph, pulls] = await Promise.all([
    requestJson('https://api.github.com/graphql', {
      method: 'POST', headers, body: JSON.stringify({ query: QUERY, variables: { login } }),
    }, fetchImpl),
    requestJson(`https://api.github.com/search/issues?q=${search}&per_page=1`, { headers }, fetchImpl),
  ]);
  const user = graph.data?.user;
  if (graph.errors?.length || !user) throw new Error(`GitHub GraphQL failed: ${JSON.stringify(graph.errors ?? 'user not found')}`);
  if (!Number.isInteger(pulls.total_count)) throw new Error('GitHub search returned no total_count');
  return {
    ...levelFrom(user.createdAt, now),
    contributions: user.contributionsCollection.contributionCalendar.totalContributions,
    pullRequests: pulls.total_count,
    stars: user.repositories.nodes.reduce((sum, repo) => sum + repo.stargazerCount, 0),
    followers: user.followers.totalCount,
  };
}
