"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");

const project = path.resolve(__dirname, "..");
const output = process.env.MEE_YAO_QA_DIR || path.join(path.dirname(project), "mee-yao-game-qa");
function report(name, data) {
  fs.mkdirSync(output, {recursive: true});
  fs.writeFileSync(path.join(output, name), JSON.stringify(data, null, 2) + "\n", "utf8");
}
function engine() {
  const scope = {console, performance, setTimeout, clearTimeout};
  scope.window = scope;
  vm.createContext(scope);
  for (const name of ["levels", "engine"]) {
    const p = path.join(project, "src", name + ".js");
    vm.runInContext(fs.readFileSync(p, "utf8"), scope, {filename:p});
  }
  return scope;
}
function playwright() {
  const candidates = [process.env.PLAYWRIGHT_PATH, "playwright"];
  for (const candidate of candidates.filter(Boolean)) {
    try {return require(candidate);} catch (e) {if(e.code !== "MODULE_NOT_FOUND") throw e;}
  }
  throw new Error("Install playwright or set PLAYWRIGHT_PATH to run browser tests.");
}
async function browser() {
  const cfg = {headless:true, args:["--autoplay-policy=no-user-gesture-required"]};
  const localChrome = path.join(process.env.ProgramFiles || "", "Google/Chrome/Application/chrome.exe");
  if (process.env.CHROME_PATH) cfg.executablePath = process.env.CHROME_PATH;
  else if (fs.existsSync(localChrome)) cfg.executablePath=localChrome;
  return playwright().chromium.launch(cfg);
}
const url = () => process.env.MEE_YAO_URL || pathToFileURL(path.join(project, "index.html")).href;
function startObservation() {
  Object.defineProperty(window, "RainGame", {
    configurable: true,
    set(GameConstructor) {
      let live;
      const ctor = new Proxy(GameConstructor, {
        construct(target, args, newTarget) {
          live = Reflect.construct(target,args,newTarget);
          return live;
        }
      });
      Object.defineProperty(window,"RainGame",{value:ctor,configurable:true,writable:true});
      // A getter keeps the UI runner on public player inputs. No test action writes game state.
      Object.defineProperty(window,"__qaReadGame",{get:()=>live,configurable:true});
    }
  });
}
module.exports={assert,fs,path,project,output,report,engine,playwright,browser,url,startObservation};

