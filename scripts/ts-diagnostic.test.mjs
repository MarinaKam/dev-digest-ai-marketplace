import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('TypeScript diagnostics never install tsc and report missing compiler without false success', () => {
  const child = spawnSync('python3', ['-B', '-c', `
import contextlib, importlib.util, io, subprocess
from unittest.mock import patch
spec = importlib.util.spec_from_file_location('diagnostic', 'plugins/engineering-paved-path/skills/typescript-expert/scripts/ts_diagnostic.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
for available in (False, True):
    commands = []
    def fake(cmd, **kwargs):
        commands.append(cmd)
        assert not cmd.startswith('npx ') or cmd.startswith('npx --no-install tsc ')
        if '--version' in cmd:
            return subprocess.CompletedProcess(cmd, 0 if available else 1, 'Version 5.0' if available else 'compiler unavailable', '')
        return subprocess.CompletedProcess(cmd, 0, 'v24' if cmd.startswith('node ') else '', '')
    output = io.StringIO()
    with patch.object(module.subprocess, 'run', side_effect=fake), contextlib.redirect_stdout(output):
        module.check_versions()
        module.check_type_errors()
        module.check_performance()
    if not available:
        assert output.getvalue().count('Not found') == 3
        assert 'No type errors' not in output.getvalue()
        assert not any('--noEmit' in cmd for cmd in commands)
    else:
        assert any('--extendedDiagnostics' in cmd for cmd in commands)
        assert 'No type errors' in output.getvalue()
`], {encoding:'utf8'});
  assert.equal(child.status, 0, child.stderr);
});
