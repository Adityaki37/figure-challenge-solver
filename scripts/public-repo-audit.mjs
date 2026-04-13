import { spawnSync } from "node:child_process";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const blockedFileMatchers = [
  {
    label: "environment file",
    test: (name) => /^\.env(\..+)?$/i.test(name) && name.toLowerCase() !== ".env.example",
  },
  {
    label: "npm auth config",
    test: (name) => /^\.npmrc$/i.test(name),
  },
  {
    label: "yarn auth config",
    test: (name) => /^\.yarnrc(?:\.yml)?$/i.test(name),
  },
  {
    label: "private key file",
    test: (name) =>
      /^(id_(rsa|dsa|ecdsa|ed25519)|.+\.(pem|key|p12|pfx))$/i.test(name),
  },
];

const secretPatterns = [
  {
    label: "private key block",
    regex: /-----BEGIN (?:RSA|OPENSSH|DSA|EC|PGP) PRIVATE KEY-----/,
  },
  {
    label: "GitHub token",
    regex: /\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{20,})\b/,
  },
  {
    label: "Google API key",
    regex: /\bAIza[0-9A-Za-z\-_]{35}\b/,
  },
  {
    label: "OpenAI-style API key",
    regex: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/,
  },
  {
    label: "AWS access key",
    regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,
  },
  {
    label: "Slack token",
    regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
  },
  {
    label: "bearer token literal",
    regex: /\bBearer\s+[A-Za-z0-9._-]{20,}\b/i,
  },
];

const assignmentPatterns = [
  {
    label: "assigned secret value",
    regex:
      /^\s*[A-Z0-9_]*(?:API[_-]?KEY|TOKEN|SECRET|PASSWORD|PASSWD|CLIENT_SECRET|ACCESS_TOKEN|REFRESH_TOKEN)[A-Z0-9_]*\s*=\s*(?!your_|example|changeme|<)[^\s#][^\r\n]*/im,
  },
];

const warningPatterns = [
  {
    label: "personal email address",
    regex: /\b[A-Z0-9._%+-]+@(gmail|outlook|hotmail|yahoo)\.com\b/i,
  },
  {
    label: "Windows home path",
    regex: /[A-Z]:\\Users\\[^\\\s]+/i,
  },
];

async function main() {
  const candidates = getGitCandidateFiles();
  const errors = [];
  const warnings = [];

  for (const relativePath of candidates) {
    const absolutePath = path.join(process.cwd(), relativePath);
    const fileName = path.basename(relativePath);

    for (const matcher of blockedFileMatchers) {
      if (matcher.test(fileName)) {
        errors.push(`${relativePath}: blocked ${matcher.label}`);
      }
    }

    let info;
    try {
      info = await stat(absolutePath);
    } catch {
      continue;
    }

    if (!info.isFile() || info.size > 1_000_000) {
      continue;
    }

    const buffer = await readFile(absolutePath);
    if (buffer.includes(0)) {
      continue;
    }

    const text = buffer.toString("utf8");

    for (const pattern of secretPatterns) {
      if (pattern.regex.test(text)) {
        errors.push(`${relativePath}: contains ${pattern.label}`);
      }
    }

    for (const pattern of assignmentPatterns) {
      if (pattern.regex.test(text)) {
        errors.push(`${relativePath}: contains ${pattern.label}`);
      }
    }

    for (const pattern of warningPatterns) {
      if (pattern.regex.test(text)) {
        warnings.push(`${relativePath}: contains ${pattern.label}`);
      }
    }
  }

  if (warnings.length > 0) {
    console.warn("Public repo audit warnings:");
    for (const warning of warnings) {
      console.warn(`  - ${warning}`);
    }
    console.warn("");
  }

  if (errors.length > 0) {
    console.error("Public repo audit failed:");
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log("Public repo audit passed. No obvious secrets or personal data were found in pushable files.");
}

function getGitCandidateFiles() {
  const result = spawnSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    {
      cwd: process.cwd(),
      encoding: "buffer",
    },
  );

  if (result.status !== 0) {
    throw new Error(
      `git ls-files failed: ${result.stderr?.toString("utf8").trim() || "unknown error"}`,
    );
  }

  return [...new Set(result.stdout.toString("utf8").split("\0").filter(Boolean))];
}

await main();
