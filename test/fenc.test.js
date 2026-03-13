"use strict";

const fs     = require("fs");
const path   = require("path");
const os     = require("os");
const crypto = require("crypto");
const { expect } = require("chai");
const {
  deriveKey,
  readHeader,
  encryptFile,
  decryptFile,
  decryptToStdout,
} = require("../bin/fenc.js");

const TMP = os.tmpdir();

function tmpPath(name) {
  return path.join(TMP, `fenc-test-${name}`);
}

function cleanup(...files) {
  for (const f of files) {
    try { fs.unlinkSync(f); } catch (_) {}
  }
}

describe("fenc – crypto helpers", function() {
  describe("deriveKey()", function() {
    it("returns a 32-byte Buffer", function() {
      const salt = crypto.randomBytes(32);
      const key  = deriveKey("password", salt);
      expect(key).to.be.instanceOf(Buffer);
      expect(key.length).to.equal(32);
    });

    it("is deterministic for the same password and salt", function() {
      const salt = Buffer.alloc(32, 0x5a);
      const k1   = deriveKey("secret", salt);
      const k2   = deriveKey("secret", salt);
      expect(k1.equals(k2)).to.be.true;
    });

    it("produces different keys for different passwords", function() {
      const salt = Buffer.alloc(32, 0x01);
      const k1   = deriveKey("aaaa", salt);
      const k2   = deriveKey("bbbb", salt);
      expect(k1.equals(k2)).to.be.false;
    });

    it("produces different keys for different salts", function() {
      const k1 = deriveKey("password", Buffer.alloc(32, 0x01));
      const k2 = deriveKey("password", Buffer.alloc(32, 0x02));
      expect(k1.equals(k2)).to.be.false;
    });
  });

  describe("readHeader()", function() {
    let headerFile;

    before(function() {
      headerFile = tmpPath("header.X");
      // Write a synthetic header: 32-byte salt + 16-byte IV + 1 dummy byte
      const salt    = Buffer.alloc(32, 0xaa);
      const iv      = Buffer.alloc(16, 0xbb);
      const payload = Buffer.alloc(1, 0xff);
      fs.writeFileSync(headerFile, Buffer.concat([salt, iv, payload]));
    });

    after(function() {
      cleanup(headerFile);
    });

    it("returns a salt of 32 bytes", function() {
      const { salt } = readHeader(headerFile);
      expect(salt.length).to.equal(32);
    });

    it("returns an IV of 16 bytes", function() {
      const { iv } = readHeader(headerFile);
      expect(iv.length).to.equal(16);
    });

    it("reads the correct salt bytes", function() {
      const { salt } = readHeader(headerFile);
      expect(salt.every(b => b === 0xaa)).to.be.true;
    });

    it("reads the correct IV bytes", function() {
      const { iv } = readHeader(headerFile);
      expect(iv.every(b => b === 0xbb)).to.be.true;
    });
  });
});

describe("fenc – encryptFile / decryptFile", function() {
  let plainFile, encFile, decFile;

  before(function() {
    plainFile = tmpPath("plain.txt");
    encFile   = tmpPath("plain.txt.X");
    decFile   = tmpPath("plain.dec.txt");
    fs.writeFileSync(plainFile, "Hello, gbase encryption!\nLine 2.\n");
  });

  after(function() {
    cleanup(plainFile, encFile, decFile);
  });

  it("encrypts to a file larger than the header (48 bytes)", function(done) {
    encryptFile(plainFile, encFile, "testkey", err => {
      expect(err).to.not.exist;
      const size = fs.statSync(encFile).size;
      expect(size).to.be.greaterThan(48);
      done(err);
    });
  });

  it("encrypted output differs from the original plaintext", function() {
    const plain = fs.readFileSync(plainFile);
    const enc   = fs.readFileSync(encFile);
    expect(enc.equals(plain)).to.be.false;
  });

  it("encrypted output has correct header length (salt + IV = 48 bytes) at offset 0", function() {
    const enc = fs.readFileSync(encFile);
    // The file must be at least 48 bytes (header only, even if content is empty)
    expect(enc.length).to.be.at.least(48);
  });

  it("decrypts back to the original content", function(done) {
    decryptFile(encFile, decFile, "testkey", err => {
      expect(err).to.not.exist;
      const original  = fs.readFileSync(plainFile, "utf8");
      const recovered = fs.readFileSync(decFile, "utf8");
      expect(recovered).to.equal(original);
      done(err);
    });
  });

  it("round-trips binary content (Buffer equality)", function(done) {
    const binFile  = tmpPath("bin.dat");
    const binEnc   = tmpPath("bin.dat.X");
    const binDec   = tmpPath("bin.dec.dat");
    const original = crypto.randomBytes(256);
    fs.writeFileSync(binFile, original);

    encryptFile(binFile, binEnc, "binkey", encErr => {
      if (encErr) return done(encErr);
      decryptFile(binEnc, binDec, "binkey", decErr => {
        if (decErr) return done(decErr);
        const recovered = fs.readFileSync(binDec);
        expect(recovered.equals(original)).to.be.true;
        cleanup(binFile, binEnc, binDec);
        done();
      });
    });
  });

  it("reports an error when decrypting with the wrong key", function(done) {
    decryptFile(encFile, tmpPath("wrong.dec"), "WRONG_KEY", err => {
      expect(err).to.be.instanceOf(Error);
      cleanup(tmpPath("wrong.dec"));
      done();
    });
  });

  it("reports an error when the input file does not exist", function(done) {
    encryptFile(tmpPath("nonexistent.txt"), tmpPath("out.X"), "key", err => {
      expect(err).to.be.instanceOf(Error);
      done();
    });
  });

  it("two encryptions of the same file produce different ciphertext (random IV/salt)", function(done) {
    const enc2 = tmpPath("plain2.X");
    encryptFile(plainFile, enc2, "testkey", err => {
      if (err) return done(err);
      const c1 = fs.readFileSync(encFile);
      const c2 = fs.readFileSync(enc2);
      expect(c1.equals(c2)).to.be.false;
      cleanup(enc2);
      done();
    });
  });
});

describe("fenc – decryptToStdout", function() {
  let plainFile, encFile;
  let stdoutChunks;
  let originalWrite;

  before(function(done) {
    plainFile = tmpPath("stdout-plain.txt");
    encFile   = tmpPath("stdout-plain.X");
    fs.writeFileSync(plainFile, "stdout test content\n");
    encryptFile(plainFile, encFile, "stdkey", done);
  });

  after(function() {
    cleanup(plainFile, encFile);
  });

  beforeEach(function() {
    stdoutChunks = [];
    originalWrite = process.stdout.write.bind(process.stdout);
    process.stdout.write = chunk => { stdoutChunks.push(chunk); return true; };
  });

  afterEach(function() {
    process.stdout.write = originalWrite;
  });

  it("writes decrypted content to stdout", function(done) {
    decryptToStdout(encFile, "stdkey", err => {
      expect(err).to.not.exist;
      const output = Buffer.concat(stdoutChunks.map(c =>
        Buffer.isBuffer(c) ? c : Buffer.from(c)
      )).toString("utf8");
      expect(output).to.equal("stdout test content\n");
      done(err);
    });
  });

  it("calls back with an Error when the key is wrong", function(done) {
    decryptToStdout(encFile, "WRONG", err => {
      expect(err).to.be.instanceOf(Error);
      done();
    });
  });
});
