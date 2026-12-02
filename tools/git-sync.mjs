// 머지 후 로컬 정리: main 최신화 + 원격에서 지워진 브랜치 삭제. 사용: npm run sync
import { execFileSync } from "node:child_process";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

git("switch", "main");
git("pull", "--prune");
const refs = git("for-each-ref", "--format=%(refname:short)\t%(upstream:track)", "refs/heads");
for (const [name, track] of refs.split("\n").map((l) => l.split("\t"))) {
  if (track === "[gone]") {
    git("branch", "-D", name); // squash 머지라 -d 로는 병합 여부를 판단 못 함
    console.log("deleted", name);
  }
}
