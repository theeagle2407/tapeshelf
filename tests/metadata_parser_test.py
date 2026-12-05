import importlib.util
from pathlib import Path
import unittest
spec = importlib.util.spec_from_file_location('metadata_parser', Path(__file__).resolve().parents[1] / 'scripts/extract-metadata.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class MetadataTests(unittest.TestCase):
    def test_extract(self):
        self.assertEqual(module.extract('<html><head><title> A &amp; B </title><meta content="Useful &amp; simple" name="description"></head><body></body></html>'), {'title':'A & B','description':'Useful & simple'})
    def test_ignore_active_content(self):
        self.assertEqual(module.extract('<head><!-- <title>Fake</title> --><script>"<title>Fake</title>"</script><template><title>Fake</title></template><title>Real</title></head><body><meta name="description" content="fake"></body>'), {'title':'Real','description':''})
    def test_missing(self):
        self.assertEqual(module.extract('<body><h1>Not metadata</h1></body>'), {'title':'','description':''})
    def test_bounds(self):
        self.assertEqual(module.extract('<head><title>'+('x'*100)+'\u202e</title></head>')['title'], 'x'*60)
