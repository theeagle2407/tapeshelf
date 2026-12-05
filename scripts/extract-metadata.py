"""Extract plain, website-supplied head metadata; never fetch or execute HTML."""
import json
import sys
from html.parser import HTMLParser
import unicodedata


def clean(value, limit):
    value = ''.join(c for c in value if unicodedata.category(c) not in ('Cc', 'Cf') or c in '\t\r\n')
    value = ' '.join(value.split())
    return value[:limit].strip()


class MetadataParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.head = False
        self.done = False
        self.title = None
        self.parts = None
        self.description = None
        self.ignored = []

    def handle_starttag(self, tag, attrs):
        if self.done:
            return
        if self.ignored:
            if tag in ('template', 'noscript', 'script', 'style', 'iframe', 'object', 'svg', 'math'):
                self.ignored.append(tag)
            return
        if tag == 'body':
            self.done = True
            self.parts = None
            return
        if tag == 'head':
            self.head = True
            return
        if not self.head:
            return
        if tag in ('template', 'noscript', 'script', 'style', 'iframe', 'object', 'svg', 'math'):
            self.ignored.append(tag)
        elif tag == 'title' and self.title is None and self.parts is None:
            self.parts = []
        elif tag == 'meta' and self.description is None:
            fields = dict(attrs)
            if (fields.get('name') or '').lower() == 'description':
                self.description = clean(fields.get('content') or '', 150)

    def handle_endtag(self, tag):
        if self.ignored:
            if tag == self.ignored[-1]:
                self.ignored.pop()
            return
        if tag == 'head':
            self.done = True
            self.parts = None
        elif tag == 'title' and self.parts is not None:
            self.title = clean(''.join(self.parts), 60)
            self.parts = None

    def handle_data(self, data):
        if self.parts is not None and not self.ignored and not self.done:
            self.parts.append(data)


def extract(html):
    parser = MetadataParser()
    parser.feed(html)
    parser.close()
    return {'title': parser.title or '', 'description': parser.description or ''}


if __name__ == '__main__':
    raw = sys.stdin.buffer.read(262145)
    if len(raw) > 262144:
        raise ValueError('HTML exceeds extraction limit')
    print(json.dumps(extract(raw.decode('utf-8', errors='strict')), ensure_ascii=True))
