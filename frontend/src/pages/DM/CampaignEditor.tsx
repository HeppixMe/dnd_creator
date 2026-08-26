import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeMouseHandler,
} from "reactflow";
import "reactflow/dist/style.css";
import { apiFetch, ApiError } from "../../api/client";
import type { Campaign, CampaignNode, CampaignNodeType, Monster } from "../../types/api";
import { renderMarkdown } from "../../lib/markdown";

const NODE_TYPE_LABELS: Record<CampaignNodeType, string> = {
  STORY: "Story", ENCOUNTER: "Begegnung", LEVEL_UP: "Stufenaufstieg", ITEM_DROP: "Item-Fund", NOTE: "Notiz",
};
const NODE_TYPE_COLORS: Record<CampaignNodeType, string> = {
  STORY: "#5865c9", ENCOUNTER: "#c0392b", LEVEL_UP: "#3c8a5c", ITEM_DROP: "#e6b95c", NOTE: "#6b6377",
};

function toFlowNode(n: CampaignNode): Node {
  return {
    id: n.id,
    position: { x: n.positionX, y: n.positionY },
    data: { label: `${NODE_TYPE_LABELS[n.type]}: ${n.title}` },
    style: { borderColor: NODE_TYPE_COLORS[n.type], borderWidth: 2, background: "#211f2b", color: "#eee7f5" },
  };
}

export function CampaignEditor() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { data: campaign } = useQuery({
    queryKey: ["campaign", id],
    queryFn: () => apiFetch<Campaign>(`/campaigns/${id}`),
    enabled: Boolean(id),
  });
  const { data: monsters } = useQuery({ queryKey: ["monsters"], queryFn: () => apiFetch<Monster[]>("/compendium/monsters") });

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [formType, setFormType] = useState<CampaignNodeType>("STORY");
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formMonsterSlugs, setFormMonsterSlugs] = useState<string[]>([]);
  const [formLevelTarget, setFormLevelTarget] = useState<number | "">("");
  const [formLinkedNoteId, setFormLinkedNoteId] = useState("");

  const [sessionDate, setSessionDate] = useState("");
  const [sessionSummary, setSessionSummary] = useState("");

  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");

  useEffect(() => {
    if (!campaign?.nodes) return;
    setNodes(campaign.nodes.map(toFlowNode));
    setEdges(
      (campaign.edges ?? []).map((e) => ({ id: e.id, source: e.sourceNodeId, target: e.targetNodeId, label: e.label ?? undefined }))
    );
  }, [campaign, setNodes, setEdges]);

  const selectedNode = useMemo(() => campaign?.nodes?.find((n) => n.id === selectedNodeId), [campaign, selectedNodeId]);

  useEffect(() => {
    if (!selectedNode) return;
    setFormType(selectedNode.type);
    setFormTitle(selectedNode.title);
    setFormDescription(selectedNode.description ?? "");
    setFormMonsterSlugs(selectedNode.monsterSlugs);
    setFormLevelTarget(selectedNode.levelTarget ?? "");
    setFormLinkedNoteId(selectedNode.linkedNoteId ?? "");
  }, [selectedNode]);

  const refetchCampaign = () => queryClient.invalidateQueries({ queryKey: ["campaign", id] });

  const onConnect = useCallback(
    async (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      try {
        await apiFetch(`/campaigns/${id}/edges`, {
          method: "POST",
          body: { sourceNodeId: connection.source, targetNodeId: connection.target },
        });
        setEdges((eds) => addEdge(connection, eds));
        refetchCampaign();
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Verbindung fehlgeschlagen.");
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id]
  );

  const onNodeDragStop: NodeMouseHandler = useCallback(
    async (_evt, node) => {
      try {
        await apiFetch(`/campaigns/${id}/nodes/${node.id}`, {
          method: "PUT",
          body: { positionX: node.position.x, positionY: node.position.y },
        });
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Position konnte nicht gespeichert werden.");
      }
    },
    [id]
  );

  const onNodeClick: NodeMouseHandler = useCallback((_evt, node) => {
    setSelectedNodeId(node.id);
  }, []);

  const addNode = async () => {
    setError(null);
    try {
      await apiFetch(`/campaigns/${id}/nodes`, {
        method: "POST",
        body: {
          type: "STORY",
          title: "Neuer Knoten",
          positionX: Math.random() * 400,
          positionY: Math.random() * 300,
        },
      });
      refetchCampaign();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Knoten konnte nicht erstellt werden.");
    }
  };

  const saveSelectedNode = async () => {
    if (!selectedNodeId) return;
    setError(null);
    try {
      await apiFetch(`/campaigns/${id}/nodes/${selectedNodeId}`, {
        method: "PUT",
        body: {
          type: formType,
          title: formTitle,
          description: formDescription,
          monsterSlugs: formMonsterSlugs,
          levelTarget: formLevelTarget === "" ? undefined : Number(formLevelTarget),
          linkedNoteId: formLinkedNoteId || null,
        },
      });
      refetchCampaign();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Speichern fehlgeschlagen.");
    }
  };

  const deleteSelectedNode = async () => {
    if (!selectedNodeId) return;
    setError(null);
    try {
      await apiFetch(`/campaigns/${id}/nodes/${selectedNodeId}`, { method: "DELETE" });
      setSelectedNodeId(null);
      refetchCampaign();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Löschen fehlgeschlagen.");
    }
  };

  const onEdgesDelete = useCallback(
    async (deleted: Edge[]) => {
      for (const e of deleted) {
        try {
          await apiFetch(`/campaigns/${id}/edges/${e.id}`, { method: "DELETE" });
        } catch {
          // best-effort - the local graph already reflects the removal
        }
      }
    },
    [id]
  );

  const addSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(`/campaigns/${id}/sessions`, {
        method: "POST",
        body: { sessionDate: sessionDate || new Date().toISOString(), summary: sessionSummary },
      });
      setSessionDate("");
      setSessionSummary("");
      refetchCampaign();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Sitzung konnte nicht gespeichert werden.");
    }
  };

  const deleteSession = async (sessionId: string) => {
    setError(null);
    try {
      await apiFetch(`/campaigns/${id}/sessions/${sessionId}`, { method: "DELETE" });
      refetchCampaign();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Löschen fehlgeschlagen.");
    }
  };

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(`/campaigns/${id}/notes`, { method: "POST", body: { title: noteTitle, body: noteBody } });
      setNoteTitle("");
      setNoteBody("");
      refetchCampaign();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Notiz konnte nicht gespeichert werden.");
    }
  };

  const deleteNote = async (noteId: string) => {
    setError(null);
    try {
      await apiFetch(`/campaigns/${id}/notes/${noteId}`, { method: "DELETE" });
      refetchCampaign();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Löschen fehlgeschlagen.");
    }
  };

  if (!campaign) return <div className="page-loading">Lädt...</div>;

  return (
    <div className="page campaign-editor-page">
      <div className="detail-header">
        <h1>{campaign.name}</h1>
        <button className="button" onClick={addNode}>+ Knoten hinzufügen</button>
      </div>
      {error && <p className="error">{error}</p>}

      <div className="campaign-editor-layout">
        <div className="campaign-flow-canvas">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeDragStop={onNodeDragStop}
            onNodeClick={onNodeClick}
            onEdgesDelete={onEdgesDelete}
            fitView
          >
            <Background />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </div>

        {selectedNode && (
          <div className="campaign-node-panel">
            <h2>Knoten bearbeiten</h2>
            <label>
              Typ
              <select value={formType} onChange={(e) => setFormType(e.target.value as CampaignNodeType)}>
                {Object.entries(NODE_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <label>
              Titel
              <input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} />
            </label>
            <label>
              Beschreibung
              <textarea value={formDescription} onChange={(e) => setFormDescription(e.target.value)} rows={4} />
            </label>
            {formType === "ENCOUNTER" && (
              <label>
                Gegner (Kompendium)
                <select
                  multiple
                  size={6}
                  value={formMonsterSlugs}
                  onChange={(e) => setFormMonsterSlugs(Array.from(e.target.selectedOptions, (o) => o.value))}
                >
                  {monsters?.map((m) => (
                    <option key={m.slug} value={m.slug}>{m.name} (HG {m.challengeRating})</option>
                  ))}
                </select>
              </label>
            )}
            {formType === "LEVEL_UP" && (
              <label>
                Zielstufe
                <input type="number" min={1} max={20} value={formLevelTarget} onChange={(e) => setFormLevelTarget(e.target.value === "" ? "" : Number(e.target.value))} />
              </label>
            )}
            <label>
              Verknüpfte Notiz
              <select value={formLinkedNoteId} onChange={(e) => setFormLinkedNoteId(e.target.value)}>
                <option value="">-- keine --</option>
                {campaign.notes?.map((n) => (
                  <option key={n.id} value={n.id}>{n.title}</option>
                ))}
              </select>
            </label>
            <div className="cta-row">
              <button className="button" onClick={saveSelectedNode}>Speichern</button>
              <button className="button secondary" onClick={deleteSelectedNode}>Löschen</button>
              <button className="link-button" onClick={() => setSelectedNodeId(null)}>Schließen</button>
            </div>
          </div>
        )}
      </div>

      <section className="play-card">
        <h2>Sitzungsprotokoll</h2>
        <form onSubmit={addSession} className="form narrow">
          <label>
            Datum
            <input type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} />
          </label>
          <label>
            Zusammenfassung
            <textarea required value={sessionSummary} onChange={(e) => setSessionSummary(e.target.value)} rows={3} />
          </label>
          <button className="button" type="submit">Sitzung protokollieren</button>
        </form>
        <ul>
          {campaign.sessions?.map((s) => (
            <li key={s.id}>
              <strong>{new Date(s.sessionDate).toLocaleDateString("de-DE")}</strong>: {s.summary}{" "}
              <button className="link-button" onClick={() => deleteSession(s.id)}>Löschen</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="play-card">
        <h2>Kampagnennotizen</h2>
        <p className="hint">Können an Knoten im Flow-Graph verknüpft werden (Feld "Verknüpfte Notiz").</p>
        <form onSubmit={addNote} className="form narrow">
          <label>
            Titel
            <input required value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} maxLength={120} />
          </label>
          <label>
            Inhalt
            <textarea required value={noteBody} onChange={(e) => setNoteBody(e.target.value)} rows={4} />
          </label>
          <button className="button" type="submit">Notiz hinzufügen</button>
        </form>
        <div className="card-grid">
          {campaign.notes?.map((n) => (
            <div key={n.id} className="card">
              <h3>{n.title}</h3>
              <div className="note-body" dangerouslySetInnerHTML={{ __html: renderMarkdown(n.body) }} />
              <button className="link-button" onClick={() => deleteNote(n.id)}>Löschen</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
