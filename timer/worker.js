// The reading site's hourly timer: a Cloudflare Worker called "manyo-site-timer", run by a Cron Trigger
// (7 minutes past every hour). It starts .github/workflows/cloudflare.yml, which rebuilds only if
// something changed. It exists because GitHub skips most of its own scheduled runs.
//
// This file is a copy for the record; what runs is in the Cloudflare account. It has no web address.
// It needs one secret, GITHUB_TOKEN: a fine-grained token for momonekomata/Pokemon-Novel alone, with
// Actions: Read and write. When the token expires, the hourly checks stop and only GitHub's own timer is
// left: make a new token and replace the secret.
const WORKFLOW = "https://api.github.com/repos/momonekomata/Pokemon-Novel/actions/workflows/cloudflare.yml";

export default {
  async scheduled(event, env) {
    if (!env.GITHUB_TOKEN) throw new Error("The GITHUB_TOKEN secret isn't set.");
    const call = (method, path, body) =>
      fetch(WORKFLOW + path, {
        method,
        headers: {
          Authorization: `Bearer ${env.GITHUB_TOKEN}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "site-timer",
        },
        body: body && JSON.stringify(body),
      });

    // GitHub switches a scheduled workflow off after 60 days without a commit. This switches it back on.
    await call("PUT", "/enable");

    const res = await call("POST", "/dispatches", { ref: "main", inputs: { force: "false" } });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
    console.log("Asked the reading site to check for changes.");
  },
};
