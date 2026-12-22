import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Text, Heading, Stack, Inline, Box, Button, Lozenge, Spinner, SectionMessage,
  Link, List, ListItem, ProgressBar, Strong, TextArea, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { Chain, Circles, VerdictLozenge, Signals, GraphNote, SEVERITY, errorText, fieldValue } from './shared.jsx';

const card = xcss({ borderWidth: 'border.width', borderStyle: 'solid', borderColor: 'color.border', borderRadius: 'border.radius', padding: 'space.150' });
const quiet = xcss({ backgroundColor: 'color.background.neutral', borderRadius: 'border.radius', padding: 'space.150' });
const KIND = { person: 'Owner', goal: 'Goal', dependency: 'Work', review: 'Pull request', deployment: 'Deploy', decision: 'Document', comment: 'Comment' };

function Score({ brief }) {
  return (
    <Stack space="space.100">
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <Inline space="space.100" alignBlock="baseline">
          <Heading as="h1">{`${brief.score}`}</Heading>
          <Text color="color.text.subtle">of 100</Text>
        </Inline>
        <VerdictLozenge verdict={brief.verdict} />
      </Inline>
      <ProgressBar value={brief.score / 100} appearance={brief.verdict === 'ready' ? 'success' : 'default'} ariaLabel={`Readiness ${brief.score} of 100`} />
      <Text><Strong>{brief.headline}</Strong></Text>
    </Stack>
  );
}

function EvidenceLine({ item }) {
  return (
    <Inline space="space.075" alignBlock="center" shouldWrap>
      <Lozenge appearance={item.fromGraph ? 'new' : 'default'}>{KIND[item.kind] || item.kind}</Lozenge>
      {item.url ? <Link href={item.url} openNewTab>{item.title}</Link> : <Text>{item.title}</Text>}
      <Text size="small" color="color.text.subtle">{item.summary}</Text>
    </Inline>
  );
}

function GapCard({ gap, evidence, busy, act }) {
  const [mode, setMode] = useState(null);
  const [reason, setReason] = useState('');
  const items = gap.evidenceIds.map((id) => evidence.find((e) => e.id === id)).filter(Boolean);
  return (
    <Box xcss={card}>
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Lozenge appearance={SEVERITY[gap.severity]} isBold={gap.severity === 'critical'}>{`${gap.severity}, minus ${gap.penalty}`}</Lozenge>
          <Text><Strong>{gap.title}</Strong></Text>
        </Inline>
        <Text>{gap.detail}</Text>
        {mode === 'evidence' && (items.length === 0
          ? <Text size="small" color="color.text.subtle">This gap is about something that is missing, so there is nothing to link to.</Text>
          : <Stack space="space.050">{items.map((e) => <EvidenceLine key={e.id} item={e} />)}</Stack>)}
        {mode === 'waive' && (
          <Stack space="space.100">
            <TextArea name="reason" placeholder="Why is it safe to ship with this gap open" value={reason} onChange={(e) => setReason(fieldValue(e))} />
            <Inline space="space.050" shouldWrap>
              <Button appearance="primary" isDisabled={busy || !reason.trim()} onClick={() => act('waiveGap', { gapId: gap.id, reason }, 'Risk accepted and recorded on the work item.')}>Accept this risk</Button>
              <Button appearance="subtle" onClick={() => setMode(null)}>Cancel</Button>
            </Inline>
          </Stack>
        )}
        {mode !== 'waive' && (
          <Inline space="space.050" shouldWrap>
            <Button spacing="compact" isDisabled={busy} onClick={() => act('createGapTask', { gapCode: gap.code, gapId: gap.id })}>Create task</Button>
            <Button spacing="compact" isDisabled={busy} onClick={() => setMode('waive')}>Accept risk</Button>
            <Button spacing="compact" appearance="subtle" onClick={() => setMode(mode === 'evidence' ? null : 'evidence')}>{mode === 'evidence' ? 'Hide evidence' : 'Evidence'}</Button>
          </Inline>
        )}
      </Stack>
    </Box>
  );
}

function WaivedGap({ gap, busy, act }) {
  return (
    <Box xcss={quiet}>
      <Stack space="space.050">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Text><Strong>{gap.title}</Strong></Text>
          <Button appearance="subtle" spacing="compact" isDisabled={busy} onClick={() => act('unwaiveGap', { gapId: gap.id }, 'Gap reopened.')}>Reopen</Button>
        </Inline>
        <Text size="small" color="color.text.subtle">{`Accepted by ${gap.waiver.by}. ${gap.waiver.reason}`}</Text>
      </Stack>
    </Box>
  );
}

/** The fewest moves worth making, in order, with the score after each one. */
function Path({ brief }) {
  if (brief.path.length === 0) return null;
  return (
    <Box xcss={quiet}>
      <Stack space="space.100">
        <Heading as="h4">Path to ready</Heading>
        <List type="ordered">
          {brief.path.map((m) => (
            <ListItem key={m.gapIds[0]}>
              <Inline space="space.075" alignBlock="center" shouldWrap>
                <Text>{m.subject ? <>Finish <Link href={`/browse/${m.subject}`} openNewTab>{m.subject}</Link></> : m.action}</Text>
                <Lozenge appearance={m.verdictAfter === 'ready' ? 'success' : 'default'}>{m.verdictAfter === 'ready' ? `${m.scoreAfter}, ready to ship` : `${m.scoreAfter}`}</Lozenge>
              </Inline>
            </ListItem>
          ))}
        </List>
      </Stack>
    </Box>
  );
}

/** A ship decision that new facts have overtaken. It sits above everything else, because it changes what people believe. */
function BrokenDecision({ check, decision }) {
  if (!check || check.holds) return null;
  return (
    <SectionMessage appearance="error" title="The ship decision no longer holds">
      <Text>{`${decision.by} decided to ship at ${decision.score} of 100. Since then, ${check.brokenBy.length === 1 ? 'this' : 'these'} opened.`}</Text>
      <List type="unordered">{check.brokenBy.map((b) => <ListItem key={b.gapId}><Text>{b.detail}</Text></ListItem>)}</List>
    </SectionMessage>
  );
}

function Decision({ brief, busy, act }) {
  const [note, setNote] = useState('');
  const last = brief.decision;
  const moved = last && (last.score !== brief.score || last.openGaps !== brief.openGaps);
  return (
    <Box xcss={quiet}>
      <Stack space="space.100">
        <Heading as="h4">Ship decision</Heading>
        {last
          ? <Text>{`${last.decision === 'ship' ? 'Ship' : 'Hold'} decided by ${last.by} on ${String(last.at).slice(0, 10)} at ${last.score} of 100.${brief.decisionCheck?.holds ? ' It still holds, and you will be told here if that changes.' : moved && !brief.decisionCheck ? ' The brief has changed since then.' : ''}`}</Text>
          : <Text color="color.text.subtle">No decision recorded yet. Recording one posts the brief, the open gaps and the accepted risks as a comment, so the call can be audited later. A ship decision is then watched, and whoever made it is told if it stops holding.</Text>}
        <TextArea name="note" placeholder="Optional note for the record" value={note} onChange={(e) => setNote(fieldValue(e))} />
        <Inline space="space.050" shouldWrap>
          <Button appearance={brief.verdict === 'ready' ? 'primary' : 'default'} isDisabled={busy} onClick={() => act('recordDecision', { decision: 'ship', note }, 'Ship decision recorded. It is being watched from now on.')}>Record ship</Button>
          <Button appearance={brief.verdict === 'ready' ? 'default' : 'primary'} isDisabled={busy} onClick={() => act('recordDecision', { decision: 'hold', note }, 'Hold decision recorded on the work item.')}>Record hold</Button>
        </Inline>
      </Stack>
    </Box>
  );
}

const App = () => {
  const [state, setState] = useState({ loading: true, error: null, brief: null });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [showEvidence, setShowEvidence] = useState(false);

  const load = useCallback(async (quietly) => {
    if (!quietly) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const brief = await invoke('getReadiness');
      setState(brief?.error ? { loading: false, error: brief, brief: null } : { loading: false, error: null, brief });
    } catch (e) {
      setState({ loading: false, error: { error: 'INVOKE_FAILED', detail: String(e) }, brief: null });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Every write goes through here, so a slow click cannot fire twice and the brief always reloads after.
  const act = useCallback(async (name, payload, done) => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const result = await invoke(name, payload);
      if (result?.error) setNotice({ type: 'error', text: errorText(result) });
      else if (name === 'createGapTask') setNotice({ type: 'success', text: result.linkedIssueKey ? `${result.linkedIssueKey} ${result.idempotent ? 'already covers this gap, so it was reused' : 'created and linked'}.` : 'That task is already being created.', link: result.linkedIssueKey });
      else setNotice({ type: 'success', text: result?.idempotent ? 'That decision is already on record.' : done });
      await load(true);
    } catch (e) {
      setNotice({ type: 'error', text: String(e).slice(0, 160) });
    } finally {
      setBusy(false);
    }
  }, [busy, load]);

  if (state.loading) {
    return <Inline space="space.100" alignBlock="center"><Spinner size="small" /><Text>Reading the context around this work</Text></Inline>;
  }
  if (state.error) {
    return (
      <Stack space="space.150">
        <SectionMessage appearance="error" title="Could not build the brief"><Text>{errorText(state.error)}</Text></SectionMessage>
        <Button onClick={() => load()}>Try again</Button>
      </Stack>
    );
  }

  const { brief } = state;
  const open = brief.gaps.filter((g) => !g.waiver);
  const waived = brief.gaps.filter((g) => g.waiver);
  return (
    <Stack space="space.200">
      <BrokenDecision check={brief.decisionCheck} decision={brief.decision} />
      <Score brief={brief} />
      {notice && (
        <SectionMessage appearance={notice.type === 'error' ? 'error' : 'success'}>
          <Text>{notice.text}{notice.link ? ' ' : ''}{notice.link && <Link href={`/browse/${notice.link}`} openNewTab>{`Open ${notice.link}`}</Link>}</Text>
        </SectionMessage>
      )}
      {brief.fromCache && <SectionMessage appearance="warning"><Text>Jira did not answer, so this is the last brief that was computed.</Text></SectionMessage>}
      <Circles plan={brief.plan} />
      <Path brief={brief} />
      {brief.plan.steps.length > 2 && <Chain plan={brief.plan} />}
      {open.length > 0 && <Heading as="h4">{`${open.length} open gap${open.length === 1 ? '' : 's'}`}</Heading>}
      {open.map((gap) => <GapCard key={gap.id} gap={gap} evidence={brief.evidence} busy={busy} act={act} />)}
      {waived.length > 0 && <Heading as="h4">{`${waived.length} accepted risk${waived.length === 1 ? '' : 's'}`}</Heading>}
      {waived.map((gap) => <WaivedGap key={gap.id} gap={gap} busy={busy} act={act} />)}
      <Stack space="space.100">
        <Heading as="h4">Context</Heading>
        <Signals signals={brief.signals} />
        <GraphNote brief={brief} />
        <Inline>
          <Button appearance="subtle" spacing="compact" onClick={() => setShowEvidence(!showEvidence)}>{showEvidence ? 'Hide evidence' : `Show all ${brief.evidence.length} evidence items`}</Button>
        </Inline>
        {showEvidence && <Stack space="space.050">{brief.evidence.map((e) => <EvidenceLine key={e.id} item={e} />)}</Stack>}
      </Stack>
      <Decision brief={brief} busy={busy} act={act} />
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <Button appearance="subtle" isDisabled={busy} onClick={() => load()}>Refresh brief</Button>
        <Text size="small" color="color.text.subtlest">{`Computed in ${brief.durationMs} ms`}</Text>
      </Inline>
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
