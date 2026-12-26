import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, Italic, Link, List, type LucideIcon } from 'lucide-react';
import { useImperativeHandle, useState, type Ref } from 'react';

import { Button } from '@/components/ui/button';

// For the form to read the text, or put some in from outside, such as a summary an LLM wrote.
export type RichTextEditorHandle = {
  isEmpty: () => boolean;
  getHtml: () => string;
  setContent: (html: string) => void;
};

type RichTextEditorProps = {
  // The hidden input's name, so the HTML is in the form's FormData like any other field.
  name: string;
  labelId: string;
  defaultValue?: string;
  invalid?: boolean;
  describedBy?: string;
  // Called on typing and on setContent, with '' when there's no text.
  onChange?: (html: string) => void;
  ref?: Ref<RichTextEditorHandle>;
};

export function RichTextEditor({
  name,
  labelId,
  defaultValue = '',
  invalid = false,
  describedBy,
  onChange,
  ref,
}: RichTextEditorProps) {
  const [html, setHtml] = useState(defaultValue);

  const editor = useEditor({
    // Only what the API keeps: see apps/api/src/episodes/clean-summary.ts.
    extensions: [
      StarterKit.configure({
        blockquote: false,
        code: false,
        codeBlock: false,
        heading: false,
        horizontalRule: false,
        orderedList: false,
        strike: false,
        trailingNode: false,
        underline: false,
        link: { openOnClick: false },
      }),
    ],
    content: defaultValue,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-labelledby': labelId,
        ...(invalid && { 'aria-invalid': 'true' }),
        ...(describedBy && { 'aria-describedby': describedBy }),
        class:
          'min-h-32 px-2.5 py-2 text-sm outline-none [&_a]:underline [&>*+*]:mt-3 [&_ul]:list-disc [&_ul]:pl-5',
      },
    },
    onUpdate: ({ editor }) => {
      const newHtml = editor.isEmpty ? '' : editor.getHTML();
      setHtml(newHtml);
      onChange?.(newHtml);
    },
  });

  // setContent fires onUpdate, so the hidden input follows.
  useImperativeHandle(
    ref,
    () => ({
      isEmpty: () => editor.isEmpty,
      getHtml: () => editor.getHTML(),
      setContent: (html) => editor.commands.setContent(html),
    }),
    [editor],
  );

  return (
    <div
      data-invalid={invalid || undefined}
      className="rounded-lg border border-input focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 data-invalid:border-destructive dark:bg-input/30"
    >
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
      <input type="hidden" name={name} value={html} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  // Re-renders only when one of these changes, not on every keystroke.
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      list: editor.isActive('bulletList'),
      link: editor.isActive('link'),
    }),
  });

  function toggleLink() {
    if (active.link) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    const href = window.prompt('Link address');
    if (href) editor.chain().focus().setLink({ href }).run();
  }

  return (
    <div role="toolbar" aria-label="Formatting" className="flex gap-1 border-b border-input p-1">
      <ToolbarButton
        label="Bold"
        icon={Bold}
        pressed={active.bold}
        onClick={() => editor.chain().focus().toggleBold().run()}
      />
      <ToolbarButton
        label="Italic"
        icon={Italic}
        pressed={active.italic}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      />
      <ToolbarButton
        label="Bullet list"
        icon={List}
        pressed={active.list}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      />
      <ToolbarButton label="Link" icon={Link} pressed={active.link} onClick={toggleLink} />
    </div>
  );
}

type ToolbarButtonProps = {
  label: string;
  icon: LucideIcon;
  pressed: boolean;
  onClick: () => void;
};

function ToolbarButton({ label, icon: Icon, pressed, onClick }: ToolbarButtonProps) {
  return (
    <Button
      type="button"
      variant={pressed ? 'secondary' : 'ghost'}
      size="icon-sm"
      aria-label={label}
      aria-pressed={pressed}
      // Keeps the focus and selection in the editor, or the next letters typed are lost.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      <Icon />
    </Button>
  );
}
