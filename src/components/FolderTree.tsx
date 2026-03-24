"use client";

import { useState } from "react";

type Folder = {
  id: number;
  name: string;
  parentId: number | null;
  sortOrder: number;
};

type TreeNode = Folder & { children: TreeNode[] };

function buildTree(folders: Folder[]): TreeNode[] {
  const map = new Map<number, TreeNode>();
  const roots: TreeNode[] = [];

  for (const f of folders) {
    map.set(f.id, { ...f, children: [] });
  }

  for (const f of folders) {
    const node = map.get(f.id)!;
    if (f.parentId && map.has(f.parentId)) {
      map.get(f.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function FolderTreeItem({
  node,
  selectedId,
  onSelect,
  onRename,
  onDelete,
  onAddChild,
  depth = 0,
}: {
  node: TreeNode;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  onRename: (id: number, name: string) => void;
  onDelete: (id: number) => void;
  onAddChild: (parentId: number) => void;
  depth?: number;
}) {
  const [expanded, setExpanded] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(node.name);
  const isSelected = selectedId === node.id;

  function handleRename() {
    if (editName.trim() && editName !== node.name) {
      onRename(node.id, editName.trim());
    }
    setEditing(false);
  }

  return (
    <div>
      <div
        className={`group flex items-center gap-1 rounded-md px-2 py-1 text-sm cursor-pointer transition-colors ${
          isSelected
            ? "bg-accent/10 text-accent"
            : "text-foreground hover:bg-card-hover"
        }`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => onSelect(isSelected ? null : node.id)}
      >
        {node.children.length > 0 ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(!expanded);
            }}
            className="text-muted hover:text-foreground text-xs w-4"
          >
            {expanded ? "▾" : "▸"}
          </button>
        ) : (
          <span className="w-4" />
        )}

        {editing ? (
          <input
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleRename();
              if (e.key === "Escape") setEditing(false);
            }}
            className="flex-1 !py-0 !px-1 text-sm !bg-background"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="flex-1 truncate">{node.name}</span>
        )}

        <span className="hidden group-hover:flex items-center gap-0.5">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAddChild(node.id);
            }}
            className="text-muted hover:text-foreground text-xs px-1"
            title="하위 폴더 추가"
          >
            +
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditing(true);
              setEditName(node.name);
            }}
            className="text-muted hover:text-foreground text-xs px-1"
            title="이름 변경"
          >
            ✎
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(node.id);
            }}
            className="text-muted hover:text-danger text-xs px-1"
            title="삭제"
          >
            ×
          </button>
        </span>
      </div>

      {expanded &&
        node.children.map((child) => (
          <FolderTreeItem
            key={child.id}
            node={child}
            selectedId={selectedId}
            onSelect={onSelect}
            onRename={onRename}
            onDelete={onDelete}
            onAddChild={onAddChild}
            depth={depth + 1}
          />
        ))}
    </div>
  );
}

export default function FolderTree({
  folders,
  selectedFolderId,
  onSelectFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
}: {
  folders: Folder[];
  selectedFolderId: number | null;
  onSelectFolder: (id: number | null) => void;
  onCreateFolder: (parentId: number | null) => void;
  onRenameFolder: (id: number, name: string) => void;
  onDeleteFolder: (id: number) => void;
}) {
  const tree = buildTree(folders);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between px-2 mb-2">
        <span className="text-xs font-medium text-muted uppercase tracking-wider">
          폴더
        </span>
        <button
          onClick={() => onCreateFolder(null)}
          className="text-muted hover:text-foreground text-sm"
          title="폴더 추가"
        >
          +
        </button>
      </div>

      <div
        className={`flex items-center rounded-md px-2 py-1 text-sm cursor-pointer transition-colors ${
          selectedFolderId === null
            ? "bg-accent/10 text-accent"
            : "text-foreground hover:bg-card-hover"
        }`}
        onClick={() => onSelectFolder(null)}
      >
        <span className="w-4" />
        <span>전체 케이스</span>
      </div>

      {tree.map((node) => (
        <FolderTreeItem
          key={node.id}
          node={node}
          selectedId={selectedFolderId}
          onSelect={onSelectFolder}
          onRename={onRenameFolder}
          onDelete={onDeleteFolder}
          onAddChild={onCreateFolder}
        />
      ))}
    </div>
  );
}
