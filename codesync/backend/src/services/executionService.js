const logger = require('../utils/logger');

const TIMEOUT_MS = parseInt(process.env.CODE_EXEC_TIMEOUT_MS || '5000');

const FORBIDDEN_PATTERNS = [
  /require\s*\(/,
  /process\s*\./,
  /global\s*\./,
  /__dirname/,
  /__filename/,
  /child_process/,
  /fs\s*\./,
  /net\s*\./,
  /http\s*\./,
  /eval\s*\(/,
  /Function\s*\(/,
  /setTimeout|setInterval/,
];

async function executeJavaScript(code) {

  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.test(code)) {
      return {
        output: '',
        error: `Security violation: forbidden pattern detected (${pattern.source})`,
        executionTime: 0,
      };
    }
  }

  const lines = code.split('\n').length;
  if (lines > 200) {
    return { output: '', error: 'Code too long (max 200 lines)', executionTime: 0 };
  }

  const logs = [];
  const sandboxConsole = {
    log: (...args) => logs.push(args.map(stringify).join(' ')),
    warn: (...args) => logs.push('[warn] ' + args.map(stringify).join(' ')),
    error: (...args) => logs.push('[error] ' + args.map(stringify).join(' ')),
    info: (...args) => logs.push('[info] ' + args.map(stringify).join(' ')),
  };

  const start = Date.now();

  try {

    let result;
    try {
      const { VM } = require('vm2');
      const vm = new VM({
        timeout: TIMEOUT_MS,
        sandbox: { console: sandboxConsole, Math, JSON, Array, Object, String, Number, Boolean },
        eval: false,
        wasm: false,
      });
      result = vm.run(code);
    } catch (requireErr) {

      const vm = require('vm');
      const ctx = vm.createContext({
        console: sandboxConsole,
        Math, JSON, Array, Object, String, Number, Boolean,
        setTimeout: undefined, setInterval: undefined,
      });
      result = vm.runInContext(code, ctx, { timeout: TIMEOUT_MS });
    }

    const executionTime = Date.now() - start;

    if (result !== undefined) {
      logs.push(`→ ${stringify(result)}`);
    }

    return { output: logs.join('\n'), error: null, executionTime };
  } catch (err) {
    const executionTime = Date.now() - start;
    logger.debug(`Code execution error: ${err.message}`);

    const isTimeout = err.message?.includes('timed out') || executionTime >= TIMEOUT_MS;
    return {
      output: logs.join('\n'),
      error: isTimeout ? `Execution timed out (${TIMEOUT_MS}ms limit)` : err.message,
      executionTime,
    };
  }
}

function stringify(val) {
  if (typeof val === 'object') {
    try { return JSON.stringify(val, null, 2); } catch { return String(val); }
  }
  return String(val);
}

module.exports = { executeJavaScript };
