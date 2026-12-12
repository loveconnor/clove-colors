"use client";

import { useEffect, useState } from "react";
import { Snippet } from "./snippet";
import { Terminal } from "honestui/icons";
import { Button } from "./ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { CheckIcon, CopyIcon } from "./icons";

const environments = [
  { label: "Hosted", url: "https://colors.connorlove.com/api/mcp" },
  { label: "Local", url: "http://localhost:3000/api/mcp" },
].map(({ label, url }) => ({
  label,
  code: JSON.stringify({ mcpServers: { "clove-colors": { url } } }, null, 2),
}));

function CopyCode({ code }: { code: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <Button size="sm" variant="ghost" onClick={copy} aria-live="polite">
        {status === "copied" ? <><CheckIcon/>Copied</> : <><CopyIcon/>Copy</>}
      </Button>
      {status === "error" && <p role="alert">Select the example below and copy it manually.</p>}
    </>
  );
}

export function ClientConfig() {
  const [active, setActive] = useState(environments[0]);
  return (
    <Tabs className="code-example not-prose" value={active.label} onValueChange={value => {
      const environment = environments.find(item => item.label === value);
      if (environment) setActive(environment);
    }}>
      <div className="example-bar">
        <TabsList variant="plain" aria-label="Client configuration">
          {environments.map(({ label }) => <TabsTrigger key={label} value={label}>{label}</TabsTrigger>)}
        </TabsList>
        <CopyCode key={active.label} code={active.code} />
      </div>
      {environments.map(({ label, code }) => (
        <TabsContent key={label} value={label}><Snippet code={code} /></TabsContent>
      ))}
    </Tabs>
  );
}

export function CodeExample({ label, code }: { label: string; code: string }) {
  return (
    <div className="code-example not-prose">
      <div className="example-bar">
        <span><Terminal aria-hidden="true" />{label}</span>
        <CopyCode code={code} />
      </div>
      <Snippet code={code} />
    </div>
  );
}
