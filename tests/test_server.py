import io, json, sys, unittest, zipfile
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server

class FakeHandler(server.Handler):
    def __init__(self, path='/', body=b'', headers=None):
        self.path=path; self.rfile=io.BytesIO(body); self.wfile=io.BytesIO(); self.headers={'Host':'127.0.0.1:8765', **(headers or {})}
        self.client_address=('127.0.0.1',1234); self.response_headers={}; self.status=None
    def send_response(self,s): self.status=s
    def send_header(self,k,v): self.response_headers[k]=v
    def end_headers(self): pass
    def payload(self): return json.loads(self.wfile.getvalue())

class BriefReadyTests(unittest.TestCase):
    def test_confirmed_unclear_and_evidence(self):
        r=server.analyze_request('Build a website with product listings. Make it modern and deliver it by 30 June.')
        self.assertGreaterEqual(r['summary']['confirmed'],1)
        self.assertGreaterEqual(r['summary']['unclear'],1)
        self.assertTrue(all(x['evidence'] in 'Build a website with product listings. Make it modern and deliver it by 30 June.' for x in r['findings']))
        self.assertTrue(any(x['term']=='modern' for x in r['vague_terms']))
    def test_missing_fields_and_questions(self):
        r=server.analyze_request('Create a mobile application with login and search.')
        fields={x['field'] for x in r['missing_fields']}
        self.assertIn('Budget',fields); self.assertIn('Acceptance criteria',fields)
        self.assertTrue(r['questions'])
    def test_brief_does_not_invent_missing_values(self):
        r=server.analyze_request('Build a website with a contact form.')
        self.assertEqual(r['brief']['budget'],'To be confirmed')
        self.assertEqual(r['brief']['timeline'],'To be confirmed')
    def test_analysis_endpoint(self):
        body=json.dumps({'text':'Build a website with user login and search.'}).encode()
        h=FakeHandler('/api/analyze',body,{'Content-Length':str(len(body))})
        server.Handler.do_POST(h)
        self.assertEqual(h.status,200); self.assertIn('findings',h.payload())
    def test_analysis_rejects_short_input(self):
        body=json.dumps({'text':'short'}).encode(); h=FakeHandler('/api/analyze',body,{'Content-Length':str(len(body))})
        server.Handler.do_POST(h); self.assertEqual(h.status,400)
    def test_upload_limits(self):
        h=FakeHandler('/api/extract',b'',{'Content-Length':'0'})
        server.Handler.do_POST(h); self.assertIn(h.status,(400,413))
    def test_txt_extraction(self): self.assertEqual(server.extract_document('a.txt',b'hello'),'hello')
    def test_docx_extraction(self):
        b=io.BytesIO(); xml='<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Scope</w:t></w:r></w:p></w:body></w:document>'
        with zipfile.ZipFile(b,'w') as z: z.writestr('word/document.xml',xml)
        self.assertEqual(server.extract_document('a.docx',b.getvalue()),'Scope')
    def test_payment_feature_does_not_imply_budget(self):
        r=server.analyze_request('Build an e-commerce website with online payment and checkout.')
        self.assertTrue(any(x['field']=='Budget' for x in r['missing_fields']))
    def test_word_on_does_not_imply_deadline(self):
        r=server.analyze_request('Create a dashboard on mobile and desktop.')
        self.assertTrue(any(x['field']=='Deadline' for x in r['missing_fields']))
    def test_negative_constraint_is_preserved(self):
        r=server.analyze_request('The website must not include payment or login.')
        self.assertTrue(any(x['status']=='constraint' and 'not include' in x['evidence'] for x in r['findings']))
    def test_rejects_private_provider_host(self): self.assertFalse(server.public_endpoint('https://127.0.0.1/v1/chat/completions'))
    def test_rejects_http_provider(self): self.assertFalse(server.public_endpoint('http://example.com/v1/chat/completions'))
    def test_rejects_unknown_provider_host(self): self.assertFalse(server.public_endpoint('https://example.com/v1/chat/completions'))
    def test_security_headers_added(self):
        h=FakeHandler('/api/health'); server.Handler.do_GET(h)
        with patch.object(server.BaseHTTPRequestHandler, 'end_headers', lambda self: None):
            server.Handler.end_headers(h)
        for key in ['X-Content-Type-Options','X-Frame-Options','Referrer-Policy','Content-Security-Policy','Permissions-Policy']:
            self.assertIn(key,h.response_headers)
    def test_static_root_is_confined(self):
        h=FakeHandler('/../server.py'); server.Handler.do_GET(h); self.assertEqual(h.status,404)


    def test_image_ocr_routes_through_ocr_engine(self):
        from unittest.mock import patch
        class FakeImage:
            width=10; height=10
            def convert(self, mode): return self
        class FakePytesseract:
            @staticmethod
            def image_to_string(image, lang="eng", timeout=0): return "Scanned invoice total 500"
        class FakeImages:
            @staticmethod
            def open(stream): return FakeImage()
        with patch.object(server, "_ocr_engine", return_value=(FakePytesseract, FakeImages)):
            self.assertIn("Scanned invoice", server.extract_document("scan.png", b"fake"))

    def test_scanned_pdf_calls_ocr_when_no_text_layer(self):
        from unittest.mock import patch
        fake_reader=type("Reader", (), {"is_encrypted":False,"pages":[type("Page",(),{"extract_text":lambda self: ""})()]})()
        with patch("pypdf.PdfReader", return_value=fake_reader):
            with patch.object(server, "extract_scanned_pdf_ocr", return_value="[Page 1 · OCR]\nScanned contract"):
                self.assertIn("Scanned contract", server.extract_document("scan.pdf", b"pdf"))

    def test_host_allowlist_supports_reverse_proxy_deployment(self):
        h=FakeHandler('/api/health', headers={'Host':'app.example.com','Origin':'https://app.example.com'})
        with patch.dict(server.os.environ, {'PROMPTBRIDGE_ALLOWED_HOSTS':'app.example.com','PROMPTBRIDGE_ALLOWED_ORIGINS':'https://app.example.com'}):
            self.assertTrue(server.Handler.local_request_allowed(h))

    def test_semantic_endpoint_requires_credentials(self):
        body=json.dumps({'text':'Build a website with account login and reporting.'}).encode()
        h=FakeHandler('/api/analyze-semantic',body,{'Content-Length':str(len(body))})
        server.Handler.do_POST(h)
        self.assertEqual(h.status,400)



    def test_feature_classification_beats_deliverable_keyword(self):
        r=server.analyze_request('Build a student portal. The portal must show attendance and assignment deadlines.')
        feature_items=[x for x in r['findings'] if 'attendance' in x['text'].lower()]
        self.assertTrue(feature_items)
        self.assertEqual(feature_items[0]['category'],'Features')

    def test_platform_requirement_is_not_misclassified_as_deliverable(self):
        r=server.analyze_request('Build a student portal. The website must work on mobile and desktop.')
        item=next(x for x in r['findings'] if 'mobile and desktop' in x['text'].lower())
        self.assertEqual(item['category'],'Platform & constraints')

    def test_possible_contradiction_is_flagged(self):
        r=server.analyze_request('The website must require user login. The website should allow users to access everything without login.')
        self.assertGreaterEqual(len(r['contradictions']),1)
        self.assertGreaterEqual(r['summary']['possible_contradictions'],1)

    def test_unrelated_positive_and_negative_requirements_not_flagged(self):
        r=server.analyze_request('The website must support login. The website must not collect payment details.')
        self.assertEqual(r['contradictions'],[])

    def test_semantic_schema_rejects_wrong_nested_types(self):
        payload={"requirements":[{"text":7,"category":"Feature","status":"confirmed","evidence":"login","rationale":"Explicit"}],"contradictions":[],"ambiguities":[],"missing_specifications":[],"assumptions":[],"acceptance_criteria":[],"clarification_questions":[]}
        valid,message=server.validate_semantic_payload(payload)
        self.assertFalse(valid)
        self.assertIn('invalid structure',message)


    def test_semantic_schema_rejects_non_text_contradiction_items(self):
        payload={"requirements":[],"contradictions":[{"items":["login",7],"explanation":"Conflict","question":"Which?"}],"ambiguities":[],"missing_specifications":[],"assumptions":[],"acceptance_criteria":[],"clarification_questions":[]}
        valid,message=server.validate_semantic_payload(payload)
        self.assertFalse(valid)
        self.assertIn('text statements',message)

    def test_semantic_schema_normalizes_unknown_status_to_unclear(self):
        payload={"requirements":[{"text":"Maybe add login","category":"Feature","status":"guess","evidence":"login","rationale":"Inference"}],"contradictions":[],"ambiguities":[],"missing_specifications":[],"assumptions":[],"acceptance_criteria":[],"clarification_questions":[]}
        valid,_=server.validate_semantic_payload(payload)
        self.assertTrue(valid)
        self.assertEqual(payload['requirements'][0]['status'],'unclear')

    def test_semantic_endpoint_returns_structured_ai_findings(self):
        from unittest.mock import patch
        semantic={"summary":"A small web app brief.","requirements":[{"text":"Build login","category":"Feature","status":"confirmed","evidence":"login","rationale":"Explicit"}],"contradictions":[],"ambiguities":[],"missing_specifications":[{"field":"Hosting","importance":"medium","question":"Where will it be hosted?"}],"assumptions":[],"acceptance_criteria":["A user can sign in."],"clarification_questions":[{"priority":"High","question":"Which identity provider?"}]}
        body=json.dumps({'text':'Build a website with login and user profiles.','api_key':'test-key','model':'test-model'}).encode()
        h=FakeHandler('/api/analyze-semantic',body,{'Content-Length':str(len(body))})
        with patch.object(server,'public_endpoint',return_value=True), patch.object(server,'call_chat_completion',return_value=json.dumps(semantic)):
            server.Handler.do_POST(h)
        self.assertEqual(h.status,200)
        self.assertEqual(h.payload()['semantic']['missing_specifications'][0]['field'],'Hosting')

    def test_empty_and_whitespace_input_rejected(self):
        for bad in ['', '   \n\t   ']:
            with self.assertRaises(ValueError):
                server.analyze_request(bad)

    def test_punctuation_only_input_rejected(self):
        with self.assertRaises(ValueError):
            server.analyze_request('!!!! ???? .... ---- ****')

    def test_unicode_emoji_gujarati_english_mixed_text(self):
        text = 'અમે એક વેબસાઇટ બનાવવા માંગીએ છીએ 🚀 Build a student portal with login and search.'
        r = server.analyze_request(text)
        self.assertGreaterEqual(r['summary']['confirmed'], 1)
        self.assertTrue(all(x['evidence'] in text for x in r['findings']))

    def test_oversized_source_returns_413(self):
        big = 'a' * (server.MAX_SOURCE_CHARS + 10)
        body = json.dumps({'text': big}).encode()
        h = FakeHandler('/api/analyze', body, {'Content-Length': str(len(body))})
        server.Handler.do_POST(h)
        self.assertEqual(h.status, 413)

    def test_health_exposes_consistent_max_source_chars(self):
        h = FakeHandler('/api/health')
        server.Handler.do_GET(h)
        self.assertEqual(h.status, 200)
        self.assertEqual(h.payload()['max_source_chars'], 180_000)

    def test_unresolved_decision_is_unclear_not_constraint(self):
        r = server.analyze_request('Build a portal with login. The launch date has not been finalised yet.')
        date_item = next(x for x in r['findings'] if 'launch date' in x['text'].lower())
        self.assertEqual(date_item['status'], 'unclear')

    def test_conditional_language_is_unclear(self):
        r = server.analyze_request('Build a web app with search. If budget allows, we could add chat.')
        chat_item = next(x for x in r['findings'] if 'chat' in x['text'].lower())
        self.assertEqual(chat_item['status'], 'unclear')

    def test_brief_contains_all_structured_sections(self):
        r = server.analyze_request('Build a website with login. The client will approve designs.')
        for key in ('project_overview', 'deliverables', 'features_and_requirements', 'constraints_and_context', 'timeline', 'budget', 'responsibilities', 'acceptance_criteria', 'open_decisions'):
            self.assertIn(key, r['brief'])
        self.assertEqual(r['brief']['budget'], 'To be confirmed')

    def test_invalid_file_type_rejected(self):
        h = FakeHandler('/api/extract', b'binary', {'Content-Length': '6', 'X-File-Name': 'malware.exe'})
        server.Handler.do_POST(h)
        self.assertEqual(h.status, 400)

    def test_empty_txt_upload_returns_422(self):
        h = FakeHandler('/api/extract', b'   \n  ', {'Content-Length': '6', 'X-File-Name': 'empty.txt'})
        server.Handler.do_POST(h)
        self.assertEqual(h.status, 422)

    def test_malformed_docx_rejected(self):
        with self.assertRaises(ValueError):
            server.extract_document('broken.docx', b'not-a-zip')

    def test_malformed_pdf_rejected(self):
        with self.assertRaises(ValueError):
            server.extract_document('broken.pdf', b'%PDF-broken')

    def test_encrypted_pdf_rejected(self):
        fake_reader = type('Reader', (), {'is_encrypted': True, 'pages': []})()
        with patch('pypdf.PdfReader', return_value=fake_reader):
            with self.assertRaises(ValueError) as ctx:
                server.extract_document('secret.pdf', b'%PDF-1.7')
        self.assertIn('Password-protected', str(ctx.exception))

    def test_semantic_invalid_json_returns_502(self):
        body = json.dumps({'text': 'Build a website with login and search.', 'api_key': 'k', 'model': 'm'}).encode()
        h = FakeHandler('/api/analyze-semantic', body, {'Content-Length': str(len(body))})
        with patch.object(server, 'public_endpoint', return_value=True), patch.object(server, 'call_chat_completion', return_value='not valid json at all'):
            server.Handler.do_POST(h)
        self.assertEqual(h.status, 502)

    def test_generate_surfaces_provider_429_and_401(self):
        for msg in (
            'Provider rejected the API key (401). Check the key and provider.',
            'Provider rate limit or quota reached (429). Wait or check your provider quota.',
            'The model provider timed out. Please retry with a shorter request.',
        ):
            body = json.dumps({'prompt': 'Hello world', 'api_key': 'k', 'model': 'm'}).encode()
            h = FakeHandler('/api/generate', body, {'Content-Length': str(len(body))})
            with patch.object(server, 'public_endpoint', return_value=True), patch.object(server, 'call_chat_completion', side_effect=ValueError(msg)):
                server.Handler.do_POST(h)
            self.assertEqual(h.status, 502)
            self.assertEqual(h.payload()['error'], msg)

    def test_semantic_schema_rejects_oversized_text(self):
        payload={"requirements":[{"text":"x"*9000,"category":"Feature","status":"confirmed","evidence":"x","rationale":"Explicit"}],"contradictions":[],"ambiguities":[],"missing_specifications":[],"assumptions":[],"acceptance_criteria":[],"clarification_questions":[]}
        valid,message=server.validate_semantic_payload(payload)
        self.assertFalse(valid)
        self.assertIn("text limit",message)

    def test_health_exposes_capabilities_and_ocr_status(self):
        h=FakeHandler('/api/health')
        with patch.object(server.Handler, 'ocr_status', return_value={"available":False,"language":"eng"}):
            server.Handler.do_GET(h)
        data=h.payload()
        self.assertEqual(h.status,200)
        self.assertTrue(data["capabilities"]["multi_document_upload"])
        self.assertEqual(data["ocr"]["language"],"eng")

    def test_ocr_uses_configured_language(self):
        class FakeImage:
            width=10; height=10
            def convert(self, mode): return self
        class FakePytesseract:
            called = {}
            @staticmethod
            def image_to_string(image, lang="eng", timeout=0):
                FakePytesseract.called["lang"] = lang
                return "OCR language test"
        class FakeImages:
            @staticmethod
            def open(stream): return FakeImage()
        with patch.object(server, "OCR_LANG", "eng+guj"):
            with patch.object(server, "_ocr_engine", return_value=(FakePytesseract, FakeImages)):
                server.extract_image_ocr(b"fake")
        self.assertEqual(FakePytesseract.called["lang"],"eng+guj")

if __name__=='__main__': unittest.main(verbosity=2)
