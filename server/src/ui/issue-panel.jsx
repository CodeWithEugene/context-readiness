import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Text, Heading, Stack, Inline, Box, Button, Lozenge, Spinner, SectionMessage,
  List, ListItem, Tag, ProgressBar, Strong, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const SEVERITY_APPEARANCE = { critical: 'removed', high: 'removed', medium: 'moved', low: 'default' };
const CONFIDENCE_APPEARANCE = { high: 'success', medium: 'moved', low: 'removed' };

const gapBox = xcss({ borderWidth: 'border.width', borderStyle: 'solid', borderColor: 'color.border', borderRadius: 'border.radius', padding: 'space.100' });

function ConfidenceBadge({ brief }) {
  return (
    <Stack space="space.100">
      <Inline space="space.100" alignBlock="baseline">
        <Heading as="h2">{`${brief.confidence}`}</Heading>
        <Text color="color.text.subtle">of 100 readiness</Text>
      </Inline>
      <ProgressBar value={brief.confidence / 100} appearance={brief.confidenceLabel === 'high' ? 'success' : 'default'} ariaLabel={`Readiness ${brief.confidence} of 100`} />
    <Inline space="space.100" alignBlock="center" shouldWrap>
      <Lozenge appearance={CONFIDENCE_APPEARANCE[brief.confidenceLabel] || 'default'}>
        {`${brief.confidenceLabel} confidence`}
      </Lozenge>
      <Lozenge appearance={brief.freshness === 'fresh' ? 'success' : brief.freshness === 'partial' ? 'moved' : 'default'}>
        {brief.freshness}
      </Lozenge>
    </Inline>
    </Stack>
  );
}

function GapCard({ gap, evidence, onCreate, busy }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Box xcss={gapBox}>
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Lozenge appearance={SEVERITY_APPEARANCE[gap.severity] || 'default'}>{gap.severity}</Lozenge>
          <Text><Strong>{gap.title}</Strong></Text>
        </Inline>
        <Text>{gap.detail}</Text>
        <Inline space="space.100" shouldWrap>
          <Button appearance={gap.suggestedAction === 'create_task' ? 'primary' : 'default'} isDisabled={busy} onClick={() => onCreate(gap)}>
            Create follow up task
          </Button>
          <Button appearance="subtle" onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Hide evidence' : 'Show evidence'}
          </Button>
        </Inline>
        {expanded && (
          <List>
            {gap.evidenceIds.map((id) => {
              const e = evidence.find((x) => x.id === id);
              return <ListItem key={id}><Text color="color.text.subtle">{e ? `${e.title}, ${e.summary}` : id}</Text></ListItem>;
            })}
          </List>
        )}
      </Stack>
    </Box>
  );
}

function Brief({ brief }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const onCreate = useCallback(async (gap) => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await invoke('createGapTask', {
        issueKey: brief.issueKey,
        gapCode: gap.code,
        summary: `Context Readiness follow up, ${gap.title}`,
        description: `${gap.detail}\n\nRaised from the Context Readiness readiness brief for ${brief.issueKey}.`,
      });
      if (result.error) setNotice({ type: 'error', text: `Could not create the task, ${result.error}` });
      else setNotice({ type: 'success', text: `Task ${result.linkedIssueKey} created and linked${result.idempotent ? ' (existing task reused)' : ''}.` });
    } catch (e) {
      setNotice({ type: 'error', text: `Could not create the task, ${String(e).slice(0, 120)}` });
    } finally {
      setBusy(false);
    }
  }, [brief.issueKey]);

  return (
    <Stack space="space.200">
      <Text color="color.text.subtle">{brief.summary ? `Readiness for ${brief.issueKey}, ${brief.summary}` : `Readiness for ${brief.issueKey}`}</Text>
      <ConfidenceBadge brief={brief} />
      {brief.freshness === 'partial' && (
        <SectionMessage appearance="warning" title="Partial context">
          <Text>The Teamwork Graph returned no data for this issue, so the brief uses Jira links and comments only. Link goals or a decision to raise confidence.</Text>
        </SectionMessage>
      )}
      {notice && (
        <SectionMessage appearance={notice.type === 'error' ? 'error' : 'success'} title={notice.type === 'error' ? 'Problem' : 'Done'}>
          <Text>{notice.text}</Text>
        </SectionMessage>
      )}
      <Heading as="h4">{brief.gaps.length === 0 ? 'No gaps found, ready to ship' : `${brief.gaps.length} gap${brief.gaps.length === 1 ? '' : 's'} before this ships`}</Heading>
      {brief.gaps.map((gap, i) => (
        <GapCard key={`${gap.code}-${i}`} gap={gap} evidence={brief.evidence} onCreate={onCreate} busy={busy} />
      ))}
      <Heading as="h4">{`Evidence, ${brief.evidence.length} item${brief.evidence.length === 1 ? '' : 's'}`}</Heading>
      {brief.evidence.length === 0 && <Text>No evidence yet. Assign an owner, link a goal or link related work.</Text>}
      <List>
        {brief.evidence.slice(0, 10).map((e) => (
          <ListItem key={e.id}>
            <Inline space="space.050" shouldWrap>
              <Tag text={e.kind} />
              <Text>{e.title}</Text>
            </Inline>
          </ListItem>
        ))}
      </List>
      {brief.graphErrors && brief.graphErrors.length > 0 && (
        <Box xcss={gapBox}>
          <Text>{`Graph notes, ${brief.graphErrors.join(' | ').slice(0, 300)}`}</Text>
        </Box>
      )}
    </Stack>
  );
}

const App = () => {
  const [state, setState] = useState({ loading: true, error: null, brief: null });

  const load = useCallback(() => {
    setState({ loading: true, error: null, brief: null });
    invoke('getReadiness')
      .then((brief) => {
        if (brief && brief.error) setState({ loading: false, error: brief, brief: null });
        else setState({ loading: false, error: null, brief });
      })
      .catch((e) => setState({ loading: false, error: { error: 'INVOKE_FAILED', detail: String(e) }, brief: null }));
  }, []);

  useEffect(() => { load(); }, [load]);

  if (state.loading) {
    return (
      <Stack space="space.200">
        <Inline space="space.100" alignBlock="center">
          <Spinner size="small" />
          <Text>Reading context from the Teamwork Graph</Text>
        </Inline>
      </Stack>
    );
  }

  if (state.error) {
    return (
      <Stack space="space.200">
        <SectionMessage appearance="error" title="Could not build the brief">
          <Text>{`${state.error.error}${state.error.requestId ? `, request ${state.error.requestId}` : ''}`}</Text>
        </SectionMessage>
        <Button onClick={load}>Try again</Button>
      </Stack>
    );
  }

  return (
    <Stack space="space.200">
      <Brief brief={state.brief} />
      <Button appearance="subtle" onClick={load}>Refresh brief</Button>
      <Text size="small" color="color.text.subtlest">{`Computed in ${state.brief.durationMs ?? 0} ms`}</Text>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
