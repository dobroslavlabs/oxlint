import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noNativeHtml } from "../../../src/rules/react/no-native-html";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

const err = (tag: string, component: string) => ({
  messageId: "forbidden" as const,
  data: { tag, component },
});

tester.run("no-native-html", noNativeHtml, {
  invalid: [
    {
      code: "const el = <button type='button'>Go</button>;",
      filename: "file.jsx",
      errors: [err("button", "Button")],
    },
    {
      code: "const el = <a href='/'>Home</a>;",
      filename: "file.tsx",
      errors: [err("a", "Link")],
    },
    {
      code: "const el = <input type='text' />;",
      filename: "file.tsx",
      errors: [err("input", "Input")],
    },
    {
      code: "const el = <textarea />;",
      filename: "file.tsx",
      errors: [err("textarea", "Textarea")],
    },
    {
      code: "const el = <select><option value='1'>One</option></select>;",
      filename: "file.tsx",
      errors: [err("select", "Select"), err("option", "SelectItem")],
    },
    {
      code: "const el = <label htmlFor='x'>Name</label>;",
      filename: "file.tsx",
      errors: [err("label", "Label")],
    },
    {
      code: "const el = <img src='/x.png' alt='' />;",
      filename: "file.tsx",
      errors: [err("img", "Image")],
    },
    {
      code: "const el = <video src='/x.mp4' controls />;",
      filename: "file.tsx",
      errors: [err("video", "Video")],
    },
    {
      code: "const el = <ul><li>One</li><li>Two</li></ul>;",
      filename: "file.tsx",
      errors: [err("ul", "List"), err("li", "ListItem"), err("li", "ListItem")],
    },
    {
      code: "const el = <ol><li>One</li></ol>;",
      filename: "file.tsx",
      errors: [err("ol", "List"), err("li", "ListItem")],
    },
    {
      code: "const el = <hr />;",
      filename: "file.tsx",
      errors: [err("hr", "Separator")],
    },
    {
      code: "const el = <audio src='/x.mp3' controls />;",
      filename: "file.tsx",
      errors: [err("audio", "Audio")],
    },
    {
      code: "const el = <picture><source srcSet='/x.webp' /><img src='/x.png' alt='' /></picture>;",
      filename: "file.tsx",
      errors: [
        err("picture", "Image"),
        err("source", "Image"),
        err("img", "Image"),
      ],
    },
    {
      code: "const el = <iframe src='/embed' title='Embed' />;",
      filename: "file.tsx",
      errors: [err("iframe", "AspectRatio")],
    },
    {
      code: "const el = <dialog open>Hi</dialog>;",
      filename: "file.tsx",
      errors: [err("dialog", "Dialog")],
    },
    {
      code: "const el = <details><summary>More</summary>Body</details>;",
      filename: "file.tsx",
      errors: [
        err("details", "Collapsible"),
        err("summary", "CollapsibleTrigger"),
      ],
    },
    {
      code: "const el = <progress value={50} max={100} />;",
      filename: "file.tsx",
      errors: [err("progress", "Progress")],
    },
    {
      code: `
        const el = (
          <table>
            <caption>Title</caption>
            <thead><tr><th>A</th></tr></thead>
            <tbody><tr><td>1</td></tr></tbody>
            <tfoot><tr><td>Sum</td></tr></tfoot>
          </table>
        );
      `,
      filename: "file.tsx",
      errors: [
        err("table", "Table"),
        err("caption", "TableCaption"),
        err("thead", "TableHeader"),
        err("tr", "TableRow"),
        err("th", "TableHead"),
        err("tbody", "TableBody"),
        err("tr", "TableRow"),
        err("td", "TableCell"),
        err("tfoot", "TableFooter"),
        err("tr", "TableRow"),
        err("td", "TableCell"),
      ],
    },
    {
      code: "const el = <div />;",
      filename: "file.tsx",
      options: [{ tags: ["div"] }],
      errors: [err("div", "Div")],
    },
  ],
  valid: [
    {
      code: "const el = <Box />;",
      filename: "file.tsx",
    },
    {
      code: "const el = <Button onClick={() => {}} />;",
      filename: "file.jsx",
    },
    {
      code: "const el = <Foo.Bar />;",
      filename: "file.tsx",
    },
    {
      code: "const el = <div className='flex' />;",
      filename: "file.tsx",
    },
    {
      code: "const el = <span>text</span>;",
      filename: "file.tsx",
    },
    {
      code: "const el = <p>ok</p>;",
      filename: "file.tsx",
    },
    {
      code: "const el = <section><main /></section>;",
      filename: "file.tsx",
    },
    {
      code: "const el = <DIV />;",
      filename: "file.tsx",
    },
    {
      code: "const el = <button />;",
      filename: "file.tsx",
      options: [{ tags: [] }],
    },
    {
      code: "const el = <button />;",
      filename: "file.tsx",
      options: [{ tags: ["a"] }],
    },
  ],
});
