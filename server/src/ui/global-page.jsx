import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Text, Heading, Stack, Inline, Box, Button, Lozenge, Spinner, SectionMessage,
  Textfield, DynamicTable, List, ListItem, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const card = xcss({ borderWidth: 'border.width', borderStyle: 'solid', borderColor: 'color.border', borderRadius: 'border.radius', padding: 'space.200' });

const CAPABILITIES = [
  { key: 'graph', label: 'Teamwork Graph scopes', detail: 'read:graph:issue:jira, read:graph:user:atlassian, read:graph:team:atlassian, read:graph:goal:atlassian' },
  { key: 'jira', label: 'Jira read and write', detail: 'read:jira-work, write:jira-work for linked follow up tasks' },
  { key: 'confluence', label: 'Confluence pages', detail: 'read:graph:page:confluence for decision evidence' },
  { key: 'agent', label: 'Rovo agent', detail: 'rovo:agent module, mention Context Readiness in Rovo Chat' },
  { key: 'mcp', label: 'Atlassian MCP tools', detail: 'rovo:mcp module, tools for external MCP clients' },
];

function Status({ ok, label }) {
  return (
    <Inline space="space.100" alignBlock="center">
      <Lozenge appearance={ok ? 'success' : 'moved'}>{ok ? 'ready' : 'check'}</Lozenge>
      <Text>{label}</Text>
    </Inline>
  );
}

function Onboarding({ status }) {
  return (
    <Box xcss={card}>
      <Stack space="space.150">
        <Heading as="h3">Getting started</Heading>
        <Text>Context Readiness turns the Teamwork Graph into a ship readiness brief for any Jira issue. Open the Context Readiness panel on an issue to see it.</Text>
        <Heading as="h4">What this site can do</Heading>
        {CAPABILITIES.map((c) => (
          <Status key={c.key} ok={status ? status[c.key] !== false : false} label={`${c.label}, ${c.detail}`} />
        ))}
        <Heading as="h4">Steps for a fresh site</Heading>
        <List type="ordered">
          <ListItem>Install the app in Jira. Ensure an organization admin granted the Teamwork Graph scopes.</ListItem>
          <ListItem>Create or open a Jira issue and open the Context Readiness panel from View app actions.</ListItem>
          <ListItem>Create a few links and a goal so the graph has evidence, or use the release view below with seeded issues.</ListItem>
          <ListItem>Ask Rovo Chat, is TD-12 ready to ship, to try the agent.</ListItem>
        </List>
      </Stack>
    </Box>
  );
}

function ReleaseView() {
  const [keys, setKeys] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const [err, setErr] = useState(null);
  const run = useCallback(async () => {
    const issueKeys = String(keys || '').split(/[\s,]+/).map((k) => k.trim().toUpperCase()).filter(Boolean);
    if (issueKeys.length === 0) return;
    setLoading(true);
    setErr(null);
    try {
      setData(await invoke('getVersionReadiness', { issueKeys }));
    } catch (e) {
      setErr(String(e).slice(0, 200));
    } finally {
      setLoading(false);
    }
  }, [keys]);

  const rows = (data?.briefs || []).map((b) => ({
    cells: [
      { key: 'k', content: b.issueKey || 'unknown' },
      { key: 'c', content: b.error ? b.error : `${b.confidence} ${b.confidenceLabel}` },
      { key: 'g', content: b.error ? '-' : String(b.gaps.length) },
      { key: 'f', content: b.freshness || '-' },
    ],
  }));

  return (
    <Box xcss={card}>
      <Stack space="space.150">
        <Heading as="h3">Release readiness</Heading>
        <Text>Paste up to ten issue keys to see one release view, worst gaps first.</Text>
        <Inline space="space.100" alignBlock="end">
          <Textfield name="issueKeys" value={keys} onChange={(e) => setKeys(e?.target?.value ?? e?.value ?? '')} placeholder="TD-12, PLAT-33509" />
          <Button appearance="primary" onClick={run} isLoading={loading}>Check readiness</Button>
        </Inline>

        {loading && <Spinner size="small" />}
        {err && <Text>{`Release check failed, ${err}`}</Text>}
        {data && (
          <>
            <Text>{`${data.summary.total} issues checked, ${data.summary.ready} ready to ship, average confidence ${data.summary.averageConfidence}`}</Text>
            <DynamicTable head={{ cells: [{ key: 'k', content: 'Issue' }, { key: 'c', content: 'Confidence' }, { key: 'g', content: 'Gaps' }, { key: 'f', content: 'Freshness' }] }} rows={rows} />
          </>
        )}
      </Stack>
    </Box>
  );
}

const App = () => {
  const [status, setStatus] = useState(null);
  useEffect(() => {
    invoke('getCapabilityStatus').then(setStatus).catch(() => setStatus(null));
  }, []);
  return (
    <Stack space="space.300">
      <Heading as="h2">Context Readiness</Heading>
      <Text>Build with context. Ship with confidence.</Text>
      <Onboarding status={status} />
      <ReleaseView />
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
