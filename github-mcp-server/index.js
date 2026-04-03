import express from "express";
import { exec } from "child_process";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3002;
const AUTO_PUSH = process.env.AUTO_PUSH === "true";

// 🔹 Helper to run shell commands safely
function runCommand(command) {
  return new Promise((resolve, reject) => {
    exec(command, { maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        return reject(stderr || error.message);
      }
      resolve(stdout);
    });
  });
}

// 🔹 TOOL: Commit Code
app.post("/tools/commit", async (req, res) => {
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Commit message is required" });
  }

  try {
    // Stage changes
    await runCommand("git add .");

    // Commit
    let commitOutput;
    try {
      commitOutput = await runCommand(`git commit -m "${message}"`);
    } catch (err) {
      if (err.includes("nothing to commit")) {
        return res.json({
          status: "noop",
          message: "Nothing to commit"
        });
      }
      throw err;
    }

    let pushOutput = null;

    // Optional push
    if (AUTO_PUSH) {
      pushOutput = await runCommand("git push");
    }

    res.json({
      status: "success",
      commit: commitOutput,
      push: pushOutput
    });

  } catch (error) {
    console.error("❌ Commit error:", error);
    res.status(500).json({ error });
  }
});

// 🔹 TOOL: Push only
app.post("/tools/push", async (req, res) => {
  try {
    const output = await runCommand("git push");

    res.json({
      status: "pushed",
      output
    });

  } catch (error) {
    res.status(500).json({ error });
  }
});

// 🔹 TOOL: Create Branch
app.post("/tools/branch", async (req, res) => {
  const { branchName } = req.body;

  if (!branchName) {
    return res.status(400).json({ error: "branchName required" });
  }

  try {
    const output = await runCommand(`git checkout -b ${branchName}`);

    res.json({
      status: "branch_created",
      output
    });

  } catch (error) {
    res.status(500).json({ error });
  }
});

// 🔹 TOOL: Git Status
app.get("/tools/status", async (req, res) => {
  try {
    const output = await runCommand("git status");

    res.json({
      status: "ok",
      output
    });

  } catch (error) {
    res.status(500).json({ error });
  }
});

// 🔹 Health Check
app.get("/", (req, res) => {
  res.send("✅ GitHub MCP Server is running");
});

// 🚀 Start Server
app.listen(PORT, () => {
  console.log(`🚀 GitHub MCP Server running at http://localhost:${PORT}`);
});