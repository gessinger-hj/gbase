#!/usr/bin/env node

const { expect } = require("chai");
const os         = require("os");
const path       = require("path");
const fs         = require("fs");

const File = require("../src/File.js");

// ─── helpers ────────────────────────────────────────────────────────────────

const tmpDir = new File(os.tmpdir(), "gbase-file-test");

function tmp(name) {
  return new File(tmpDir, name);
}

// ─── suite ──────────────────────────────────────────────────────────────────

describe("File", function() {

  before(function() {
    tmpDir.mkdirs();
  });

  after(function() {
    // clean up every file created during the suite
    tmpDir.ls().forEach(p => {
      try { fs.unlinkSync(p); } catch (_) {}
    });
    try { fs.rmdirSync(tmpDir.toString()); } catch (_) {}
  });

  // ── constructor ───────────────────────────────────────────────────────────

  describe("constructor", function() {
    it("accepts a string path", function() {
      const f = new File("/some/path");
      expect(f.toString()).to.equal("/some/path");
    });

    it("joins path and name when both given", function() {
      const f = new File("/some", "file.txt");
      expect(f.toString()).to.equal(path.join("/some", "file.txt"));
    });

    it("accepts another File as path argument", function() {
      const parent = new File("/some/dir");
      const child  = new File(parent, "file.txt");
      expect(child.toString()).to.equal(path.join("/some/dir", "file.txt"));
    });
  });

  // ── path helpers ──────────────────────────────────────────────────────────

  describe("path helpers", function() {
    const f = new File("/some/dir/file.txt");

    it("getName() returns the basename", function() {
      expect(f.getName()).to.equal("file.txt");
    });

    it("getParent() returns the parent directory string", function() {
      expect(f.getParent()).to.equal("/some/dir");
    });

    it("getParentFile() returns parent as a File instance", function() {
      const p = f.getParentFile();
      expect(p).to.be.instanceof(File);
      expect(p.toString()).to.equal("/some/dir");
    });
  });

  // ── exists / isFile / isDirectory ─────────────────────────────────────────

  describe("existence checks", function() {
    it("exists() returns false for a non-existent path", function() {
      expect(tmp("no-such-file.txt").exists()).to.be.false;
    });

    it("exists() returns true after the file is created", function() {
      const f = tmp("exists-check.txt");
      f.write("hello");
      expect(f.exists()).to.be.true;
      f.remove();
    });

    it("isFile() returns true for a regular file", function() {
      const f = tmp("isfile-check.txt");
      f.write("x");
      expect(f.isFile()).to.be.true;
      expect(f.isDirectory()).to.be.false;
      f.remove();
    });

    it("isDirectory() returns true for a directory", function() {
      expect(tmpDir.isDirectory()).to.be.true;
      expect(tmpDir.isFile()).to.be.false;
    });

    it("isFile() returns false for a non-existent path", function() {
      expect(tmp("ghost.txt").isFile()).to.be.false;
    });

    it("isDirectory() returns false for a non-existent path", function() {
      expect(tmp("ghost-dir").isDirectory()).to.be.false;
    });
  });

  // ── write / read ──────────────────────────────────────────────────────────

  describe("write and read", function() {
    it("write() creates an empty file when called with no argument", function() {
      const f = tmp("empty.txt");
      f.write();
      expect(f.exists()).to.be.true;
      expect(f.length()).to.equal(0);
      f.remove();
    });

    it("write(string) and getString() round-trip", function() {
      const f = tmp("rw-string.txt");
      f.write("hello world");
      expect(f.getString()).to.equal("hello world");
      f.remove();
    });

    it("write(Buffer) and toBuffer() round-trip", function() {
      const f   = tmp("rw-buffer.bin");
      const buf = Buffer.from([0x01, 0x02, 0x03]);
      f.write(buf);
      expect(f.toBuffer()).to.deep.equal(buf);
      f.remove();
    });

    it("getCharStream() returns a readable stream", function(done) {
      const f = tmp("charstream.txt");
      f.write("stream me");
      const chunks = [];
      f.getCharStream()
        .on("data",  d => chunks.push(d))
        .on("end",   () => { expect(chunks.join("")).to.equal("stream me"); f.remove(); done(); })
        .on("error", done);
    });

    it("getBinaryStream() returns a readable stream", function(done) {
      const f = tmp("binstream.bin");
      f.write(Buffer.from([0xAB, 0xCD]));
      const chunks = [];
      f.getBinaryStream()
        .on("data",  d => chunks.push(d))
        .on("end",   () => { expect(Buffer.concat(chunks)).to.deep.equal(Buffer.from([0xAB, 0xCD])); f.remove(); done(); })
        .on("error", done);
    });
  });

  // ── stat / length / lastModified ──────────────────────────────────────────

  describe("stat helpers", function() {
    let f;
    before(function() {
      f = tmp("stat-file.txt");
      f.write("12345");
    });
    after(function() { f.remove(); });

    it("length() returns the byte count", function() {
      expect(f.length()).to.equal(5);
    });

    it("stat() returns an fs.Stats object", function() {
      const st = f.stat();
      expect(st).to.have.property("size", 5);
    });

    it("lastModified() returns a recent timestamp", function() {
      const now = Date.now();
      expect(f.lastModified()).to.be.closeTo(now, 5000);
    });
  });

  // ── getAbsolutePath / getAbsoluteFile ─────────────────────────────────────

  describe("absolute path", function() {
    it("getAbsolutePath() returns a string", function() {
      const p = tmpDir.getAbsolutePath();
      expect(p).to.be.a("string");
      expect(path.isAbsolute(p)).to.be.true;
    });

    it("getAbsoluteFile() returns a File with the same absolute path", function() {
      const abs = tmpDir.getAbsoluteFile();
      expect(abs).to.be.instanceof(File);
      expect(abs.toString()).to.equal(tmpDir.getAbsolutePath());
    });
  });

  // ── directory listing ─────────────────────────────────────────────────────

  describe("directory listing", function() {
    let dir;
    before(function() {
      dir = tmp("ls-dir");
      dir.mkdirs();
      new File(dir, "a.txt").write("a");
      new File(dir, "b.txt").write("b");
      new File(dir, "c.log").write("c");
      new File(dir, "sub").mkdirs();
    });
    after(function() {
      ["a.txt", "b.txt", "c.log"].forEach(n => new File(dir, n).remove());
      try { fs.rmdirSync(new File(dir, "sub").toString()); } catch (_) {}
      try { fs.rmdirSync(dir.toString()); } catch (_) {}
    });

    it("ls() returns all entries", function() {
      expect(dir.ls()).to.have.lengthOf(4);
    });

    it("ls('*.txt') returns only .txt files", function() {
      const result = dir.ls("*.txt");
      expect(result).to.have.lengthOf(2);
      result.forEach(p => expect(p).to.match(/\.txt$/));
    });

    it("lsFiles() returns only regular files", function() {
      const result = dir.lsFiles();
      expect(result).to.have.lengthOf(3);
      result.forEach(p => expect(fs.statSync(p).isFile()).to.be.true);
    });

    it("lsDirs() returns only directories", function() {
      const result = dir.lsDirs();
      expect(result).to.have.lengthOf(1);
      expect(result[0]).to.include("sub");
    });

    it("lsRegExp() filters by regular expression", function() {
      const result = dir.lsRegExp("\\.log$");
      expect(result).to.have.lengthOf(1);
      expect(result[0]).to.include("c.log");
    });

    it("_ls() throws when called on a file", function() {
      const f = new File(dir, "a.txt");
      expect(() => f.ls()).to.throw(Error, "Not a directory");
    });
  });

  // ── mkdirs ────────────────────────────────────────────────────────────────

  describe("mkdirs", function() {
    it("creates nested directories", function() {
      const d = tmp("mk/nested/dirs");
      d.mkdirs();
      expect(d.isDirectory()).to.be.true;
      // cleanup
      fs.rmdirSync(d.toString());
      fs.rmdirSync(new File(tmp("mk"), "nested").toString());
      fs.rmdirSync(tmp("mk").toString());
    });
  });

  // ── remove ────────────────────────────────────────────────────────────────

  describe("remove", function() {
    it("deletes the file", function() {
      const f = tmp("to-delete.txt");
      f.write("bye");
      expect(f.exists()).to.be.true;
      f.remove();
      expect(f.exists()).to.be.false;
    });

    it("does not throw when file does not exist", function() {
      expect(() => tmp("no-such.txt").remove()).to.not.throw();
    });
  });

  // ── renameTo ──────────────────────────────────────────────────────────────

  describe("renameTo", function() {
    it("renames file using a string path", function() {
      const src = tmp("rename-src.txt");
      const dst = tmp("rename-dst.txt");
      src.write("data");
      src.renameTo(dst.toString());
      expect(src.exists()).to.be.false;
      expect(dst.exists()).to.be.true;
      dst.remove();
    });

    it("renames file using a File argument", function() {
      const src = tmp("rename2-src.txt");
      const dst = tmp("rename2-dst.txt");
      src.write("data");
      src.renameTo(dst);
      expect(src.exists()).to.be.false;
      expect(dst.exists()).to.be.true;
      dst.remove();
    });
  });

  // ── getJSON ───────────────────────────────────────────────────────────────

  describe("getJSON", function() {
    it("parses a JSON file", function() {
      const f   = tmp("data.json");
      const obj = { name: "gbase", version: 2 };
      f.write(JSON.stringify(obj));
      expect(f.getJSON()).to.deep.equal(obj);
      f.remove();
    });
  });

  // ── getList ───────────────────────────────────────────────────────────────

  describe("getList", function() {
    it("returns lines of a text file as an array", function() {
      const f = tmp("lines.txt");
      f.write("line1\nline2\nline3");
      expect(f.getList()).to.deep.equal(["line1", "line2", "line3"]);
      f.remove();
    });

    it("handles Windows-style CRLF line endings", function() {
      const f = tmp("crlf.txt");
      f.write(Buffer.from("line1\r\nline2\r\nline3"));
      expect(f.getList()).to.deep.equal(["line1", "line2", "line3"]);
      f.remove();
    });

    it("filters out empty lines", function() {
      const f = tmp("empty-lines.txt");
      f.write("a\n\nb\n\nc");
      expect(f.getList()).to.deep.equal(["a", "b", "c"]);
      f.remove();
    });

    it("returns an empty array for a non-existent file", function() {
      expect(tmp("ghost.txt").getList()).to.deep.equal([]);
    });
  });

  // ── visit ─────────────────────────────────────────────────────────────────

  describe("visit", function() {
    let dir;
    before(function() {
      dir = tmp("visit-dir");
      dir.mkdirs();
      new File(dir, "f1.txt").write("1");
      new File(dir, "f2.txt").write("2");
      const sub = new File(dir, "sub");
      sub.mkdirs();
      new File(sub, "f3.txt").write("3");
    });
    after(function() {
      new File(new File(dir, "sub"), "f3.txt").remove();
      try { fs.rmdirSync(new File(dir, "sub").toString()); } catch (_) {}
      ["f1.txt", "f2.txt"].forEach(n => new File(dir, n).remove());
      try { fs.rmdirSync(dir.toString()); } catch (_) {}
    });

    it("visits all files and directories recursively", function() {
      const visited = { dirs: [], files: [] };
      dir.visit({
        visitDirectory: function(f) { visited.dirs.push(f.getName()); return true; },
        visitFile:      function(f) { visited.files.push(f.getName()); return true; },
      });
      expect(visited.dirs).to.include("visit-dir");
      expect(visited.dirs).to.include("sub");
      expect(visited.files).to.have.members(["f1.txt", "f2.txt", "f3.txt"]);
    });

    it("stops descending when visitDirectory returns false", function() {
      const files = [];
      dir.visit({
        visitDirectory: function(f) { return f.getName() !== "sub"; },
        visitFile:      function(f) { files.push(f.getName()); return true; },
      });
      expect(files).to.have.members(["f1.txt", "f2.txt"]);
      expect(files).to.not.include("f3.txt");
    });
  });

});
