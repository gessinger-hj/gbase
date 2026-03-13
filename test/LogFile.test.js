#!/usr/bin/env node

const { expect } = require("chai");
const os         = require("os");

const g   = require("../index.js");
const Log = g.LogFile;

describe("LogFile", function() {
  const dir     = new g.File(os.tmpdir(), "gbase-test");
  const logFile = new g.File(dir, "Log.test.log");
  let log;

  before(function() {
    dir.mkdirs();
    log = Log.createInstance();
    log.init(`level=notice,file=${logFile}`);
  });

  after(function() {
    if (logFile.exists()) logFile.remove();
  });

  it("writes all log levels to file", function() {
    log.emergency("-emergency---------------");
    log.alert    ("-alert---------------");
    log.critical ("-critical---------------");
    log.debug    ("-debug---------------");
    log.setLevel(log.LogLevel.DEBUG);
    log.error  ("-error---------------");
    log.warning("-warning---------------");
    log.info   ("-info---------------");
    log.notice ("-notice---------------");
    log.debug  ("-debug---------------");
  });

  it("captures redirected output", function() {
    log.redirectOutput();
    console.log  ("4 ---- console.log ---------");
    console.error("4 ---- console.error ---------");
    console.warn ("4 ---- console.warn ---------");
    console.info ("4 ---- console.info ---------");
    process.stdout.write("5 ---- write ---------\n");
    log.unredirectOutput();
  });

  it("check output", function(done) {
    setTimeout(() => {
      const content = logFile.getString();
      expect(logFile.length()).to.be.above(0);
      [
        "emergency",
        "-alert---------------",
        "-critical---------------",
        "-debug---------------",
        "-error---------------",
        "-warning---------------",
        "-info---------------",
        "-notice---------------",
        "4 ---- console.log ---------",
        "4 ---- console.error ---------",
        "4 ---- console.warn ---------",
        "4 ---- console.info ---------",
        "5 ---- write ---------",
      ].forEach(expected => expect(content).to.include(expected));
      done();
    }, 1000);
  });
});
