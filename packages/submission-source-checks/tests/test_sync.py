import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('sync', Path(__file__).resolve().parents[1] / 'tools/sync.py')
sync = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sync)

class SyncTests(unittest.TestCase):
    def test_generation_is_deterministic_and_detects_consumer_edits(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for platform in ('contest', 'problems'):
                sync.sync(root, platform, False)
                self.assertEqual(sync.sync(root, platform, True), [])
            target = root / 'src/shared/lib/sourceTokens.ts'
            target.write_text(target.read_text() + '// drift\n')
            self.assertEqual(sync.sync(root, 'problems', True), ['src/shared/lib/sourceTokens.ts'])

    def test_both_clients_use_identical_implementations_and_dialogs(self):
        def normalized(platform):
            return {name.replace('/contest/', '/'): value for name, value in sync.generated_files(platform).items()
                    if not name.endswith('.json')}
        self.assertEqual(normalized('contest'), normalized('problems'))

if __name__ == '__main__':
    unittest.main()
