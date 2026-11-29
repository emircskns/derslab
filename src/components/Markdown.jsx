import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: false });

// Ders içerikleri ekip tarafından yazılır; kullanıcı girdisi buradan geçmez.
export function Markdown({ text }) {
  return <div className="md" dangerouslySetInnerHTML={{ __html: marked.parse(text || '') }} />;
}
