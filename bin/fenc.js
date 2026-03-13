#!/usr/bin/env node

const fs     = require("fs");
const path   = require("path");
const crypto = require("crypto");
const g      = require("gbase");

// ─── encryption constants ─────────────────────────────────────────────────────
//
// File format for encrypted .X files:
//   [32 bytes PBKDF2 salt][16 bytes AES IV][ciphertext…]
//
const ALGORITHM        = "aes-256-cbc";
const SALT_LEN         = 32;
const IV_LEN           = 16;
const KEY_LEN          = 32;
const PBKDF2_ITER      = 100_000;
const PBKDF2_DIGEST    = "sha256";
const HEADER_LEN       = SALT_LEN + IV_LEN;

// ─── crypto helpers ───────────────────────────────────────────────────────────

function deriveKey(password, salt) {
  return crypto.pbkdf2Sync(password, salt, PBKDF2_ITER, KEY_LEN, PBKDF2_DIGEST);
}

function readHeader(inputPath) {
  const header = Buffer.alloc(HEADER_LEN);
  const fd     = fs.openSync(inputPath, "r");
  fs.readSync(fd, header, 0, HEADER_LEN, 0);
  fs.closeSync(fd);
  return { salt: header.subarray(0, SALT_LEN), iv: header.subarray(SALT_LEN) };
}

function encryptFile(inputPath, outputPath, password, callback) {
  const salt    = crypto.randomBytes(SALT_LEN);
  const iv      = crypto.randomBytes(IV_LEN);
  const key     = deriveKey(password, salt);
  const cipher  = crypto.createCipheriv(ALGORITHM, key, iv);
  const input   = fs.createReadStream(inputPath);
  const output  = fs.createWriteStream(outputPath);

  output.write(salt);
  output.write(iv);

  input.on("data",  chunk => output.write(cipher.update(chunk)));
  input.on("error", err   => { fs.unlink(outputPath, () => {}); callback(err); });
  input.on("end", () => {
    try {
      output.write(cipher.final());
      output.end();
      output.on("close", () => callback());
    } catch (e) {
      fs.unlink(outputPath, () => {});
      callback(e);
    }
  });
}

function decryptFile(inputPath, outputPath, password, callback) {
  const { salt, iv } = readHeader(inputPath);
  const key          = deriveKey(password, salt);
  const decipher     = crypto.createDecipheriv(ALGORITHM, key, iv);
  const input        = fs.createReadStream(inputPath, { start: HEADER_LEN });
  const output       = fs.createWriteStream(outputPath);

  input.on("data",  chunk => output.write(decipher.update(chunk)));
  input.on("error", err   => { fs.unlink(outputPath, () => {}); callback(err); });
  input.on("end", () => {
    try {
      output.write(decipher.final());
      output.end();
      output.on("close", () => callback());
    } catch (e) {
      fs.unlink(outputPath, () => {});
      callback(e);
    }
  });
}

function decryptToStdout(inputPath, password, callback) {
  const { salt, iv } = readHeader(inputPath);
  const key          = deriveKey(password, salt);
  const decipher     = crypto.createDecipheriv(ALGORITHM, key, iv);
  const input        = fs.createReadStream(inputPath, { start: HEADER_LEN });

  input.on("data",  chunk => process.stdout.write(decipher.update(chunk)));
  input.on("error", callback);
  input.on("end", () => {
    try {
      process.stdout.write(decipher.final());
      callback();
    } catch (e) {
      callback(e);
    }
  });
}

// ─── exports (for testing) ────────────────────────────────────────────────────

module.exports = { deriveKey, readHeader, encryptFile, decryptFile, decryptToStdout };

// ─── CLI ──────────────────────────────────────────────────────────────────────

/* istanbul ignore next */
function usage(errorMsg) {
  if (errorMsg) {
    console.error(errorMsg);
    console.error();
  }
  console.log("fenc - encrypt / decrypt a file");
  console.log("Usage: fenc args");
  console.log("  --in=<file>     input file");
  console.log("                  if <file> ends with .X: decrypt, else encrypt");
  console.log("  --out=<file>    output file (optional)");
  console.log("                  encrypt default: <in-file>.X");
  console.log("                  decrypt default: <in-file> minus .X");
  console.log("  --key=<key>     encryption key (prompted if omitted)");
  console.log("version: 2.0  (AES-256-CBC, PBKDF2/SHA-256 key derivation)");
  process.exit(errorMsg ? 1 : 0);
}

function execute(inp, out, key) {
  if (!inp) usage("Missing --in=<file>");
  if (!key) usage("Missing --key=<key>");

  const isDecrypt = inp.endsWith(".X");

  if (isDecrypt) {
    if (!out) {
      const base = path.basename(inp);
      out = path.join(path.dirname(inp), base.slice(0, -2));  // strip .X
    }
    const outputToStdout = g.getProperty("out") === undefined && !process.argv[2];
    if (outputToStdout) {
      decryptToStdout(inp, key, err => {
        if (err) console.error(err);
        process.exit(err ? 1 : 0);
      });
    } else {
      decryptFile(inp, out, key, err => {
        if (err) console.error(err);
        else     console.log("done");
      });
    }
  } else {
    if (!out) out = inp + ".X";
    encryptFile(inp, out, key, err => {
      if (err) console.error(err);
      else     console.log("done");
    });
  }
}

if (require.main === module) {
  if (g.getProperty("help") || process.argv.length === 2) {
    usage();
  }

  let inp = g.getProperty("in");
  let out = g.getProperty("out");
  let key = g.getProperty("key");

  // allow positional: fenc somefile.txt (or somefile.txt.X)
  if (!inp) {
    const file = process.argv[2];
    if (file && fs.existsSync(file)) {
      inp = file;
    }
  }

  if (!key) {
    const prompt = require("cli-prompt");
    prompt.password("pwd: ", function(pwd) {
      key = pwd;
      execute(inp, out, key);
    });
  } else {
    execute(inp, out, key);
  }
}


