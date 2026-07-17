import { defineRule } from "@oxlint/plugins";

/**
 * High-confidence native HTML tags that almost always have a design-system
 * counterpart. Safe default for any component library.
 */
export const HIGH_CONFIDENCE_TAGS = [
  "button",
  "a",
  "input",
  "textarea",
  "select",
  "option",
  "optgroup",
  "label",
  "img",
  "video",
  "audio",
  "picture",
  "source",
  "iframe",
  "dialog",
  "details",
  "summary",
  "progress",
  "ul",
  "ol",
  "li",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "caption",
  "hr",
] as const;

export type HighConfidenceTag = (typeof HIGH_CONFIDENCE_TAGS)[number];

/**
 * Preferred UI component names for banned tags (examples for lint messages —
 * not import paths).
 */
export const SUGGESTED_COMPONENTS: Record<HighConfidenceTag, string> = {
  button: "Button",
  a: "Link",
  input: "Input",
  textarea: "Textarea",
  select: "Select",
  option: "SelectItem",
  optgroup: "SelectGroup",
  label: "Label",
  img: "Image",
  video: "Video",
  audio: "Audio",
  picture: "Image",
  source: "Image",
  iframe: "AspectRatio",
  dialog: "Dialog",
  details: "Collapsible",
  summary: "CollapsibleTrigger",
  progress: "Progress",
  ul: "List",
  ol: "List",
  li: "ListItem",
  table: "Table",
  thead: "TableHeader",
  tbody: "TableBody",
  tfoot: "TableFooter",
  tr: "TableRow",
  th: "TableHead",
  td: "TableCell",
  caption: "TableCaption",
  hr: "Separator",
};

/** Suggest a PascalCase component name for a native tag. */
export const suggestComponent = (tag: string): string => {
  const known = SUGGESTED_COMPONENTS[tag as HighConfidenceTag];
  if (known) {
    return known;
  }
  return tag.charAt(0).toUpperCase() + tag.slice(1);
};

export type NoNativeHtmlOptions = [
  {
    /**
     * Native HTML tag names to ban (lowercase).
     * Defaults to {@link HIGH_CONFIDENCE_TAGS}.
     */
    tags?: string[];
  }?,
];

/**
 * Ban high-confidence native HTML tags in JSX/TSX so callers use prebuilt
 * design-system components instead.
 *
 * Custom components (`Button`, `Box`) and member expressions (`Foo.Bar`) are allowed.
 * Layout tags like `div` / `span` are not banned by default.
 */
export const noNativeHtml = defineRule({
  createOnce(context) {
    let banned = new Set<string>();

    return {
      before() {
        const options = context.options as NoNativeHtmlOptions;
        const tags = options[0]?.tags ?? HIGH_CONFIDENCE_TAGS;
        banned = new Set([...tags].map((tag) => tag.toLowerCase()));
        // `false` skips this file; otherwise continue traversal.
        return banned.size === 0 ? false : undefined;
      },
      JSXOpeningElement(node) {
        const { name } = node;
        if (name.type !== "JSXIdentifier") {
          return;
        }

        const tag = name.name;
        // Native HTML tags are lowercase; components are PascalCase.
        if (tag !== tag.toLowerCase()) {
          return;
        }

        if (!banned.has(tag)) {
          return;
        }

        context.report({
          messageId: "forbidden",
          data: { tag, component: suggestComponent(tag) },
          node: name,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow high-confidence native HTML tags in favor of prebuilt components",
    },
    messages: {
      forbidden:
        "Native HTML `<{{tag}}>` is not allowed. Use `<{{component}}>` from your existing UI components instead.",
    },
    schema: [
      {
        type: "object",
        properties: {
          tags: {
            type: "array",
            items: { type: "string", minLength: 1 },
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
    type: "suggestion",
  },
});
