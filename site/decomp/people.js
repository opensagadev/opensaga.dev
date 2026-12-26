// Everyone who committed to a project, from GitHub's own count. `data-repos` names one
// repository or several, whose counts are added up. The answers are kept for six hours,
// because GitHub allows an address only 60 requests an hour.
(async function () {
  "use strict";
  const AGE = 6 * 60 * 60 * 1000;
  async function contributors(repo) {
    const key = "contributors:" + repo;
    try {
      const kept = JSON.parse(localStorage.getItem(key));
      if (kept && Date.now() - kept.time < AGE) return kept.people;
    } catch { /* no storage: ask every time */ }
    const response = await fetch(`https://api.github.com/repos/${repo}/contributors?per_page=100`);
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const people = (await response.json()).filter(p => p.type === "User").map(p => [p.login, p.avatar_url, p.contributions]);
    try { localStorage.setItem(key, JSON.stringify({ time: Date.now(), people })); } catch { /* no storage */ }
    return people;
  }

  for (const list of document.querySelectorAll(".people")) {
    const repos = list.dataset.repos.split(" "), sum = new Map();
    for (const answer of await Promise.allSettled(repos.map(contributors))) {
      for (const [login, picture, commits] of answer.value || []) {
        const person = sum.get(login) || { login, picture, commits: 0 };
        person.commits += commits;
        sum.set(login, person);
      }
    }
    // people first, the AI they work with last
    const people = [...sum.values()].sort((a, b) => (a.login === "claude") - (b.login === "claude") || b.commits - a.commits);
    for (const { login, picture, commits } of people) {
      const link = document.createElement("a"), image = new Image(56, 56), name = document.createElement("b"), count = document.createElement("small");
      link.href = "https://github.com/" + encodeURIComponent(login);
      image.src = picture + "&s=112";
      image.alt = "";
      image.loading = "lazy";
      name.textContent = login;
      count.textContent = `${commits.toLocaleString("en")} commit${commits === 1 ? "" : "s"}`;
      link.append(image, name, count);
      list.append(link);
    }
    if (!people.length) for (const repo of repos) {
      const link = document.createElement("a");
      link.href = `https://github.com/${repo}/graphs/contributors`;
      link.textContent = `${repo} on GitHub`;
      list.append(link);
    }
  }
})();
