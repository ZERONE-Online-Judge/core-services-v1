import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from "lucide-react";

export type ProblemMatch = { id: string; title: string };
type SearchProps = {
  initial?: string;
  selectedId?: string;
  exactOnly?: boolean;
  queryKey: readonly unknown[];
  search: (
    keyword: string,
    page: number,
    signal: AbortSignal,
  ) => Promise<{ items: ProblemMatch[]; total?: number }>;
  onSelect: (item: ProblemMatch) => void;
  onClose: () => void;
};

export const problemSearchPageSize = 20;
function term(text: string) {
  return text.trim().replace(/^#\s*(?=\d+$)/, "");
}

export function ProblemSearchDialog({
  initial = "",
  selectedId,
  exactOnly,
  queryKey,
  search,
  onSelect,
  onClose,
}: SearchProps) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const backdrop = useRef(false);
  const [entry, setEntry] = useState(initial);
  const [keyword, setKeyword] = useState(term(initial));
  const [composing, setComposing] = useState(false);
  const [page, setPage] = useState(0);
  const [cursor, setCursor] = useState(0);
  const value = term(entry);
  const waiting = composing || value !== keyword;
  const prompt = exactOnly && !value;

  useEffect(() => {
    const current = dialog.current!;
    const trigger = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    current.showModal();
    input.current?.focus({ preventScroll: true });
    input.current?.select();
    return () => {
      current.close();
      document.body.style.overflow = overflow;
      if (trigger instanceof window.HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (composing || value === keyword) return;
    const timer = setTimeout(() => setKeyword(value), 220);
    return () => clearTimeout(timer);
  }, [value, keyword, composing]);

  const results = useQuery({
    queryKey: [...queryKey, keyword, page],
    queryFn: ({ signal }) => search(keyword, page, signal),
    enabled: !waiting && !prompt,
    staleTime: 30_000,
    retry: false,
  });
  const matches =
    waiting || prompt || results.isError ? [] : (results.data?.items ?? []);
  // A title may also contain the requested number. Prefer the exact ID on Enter.
  const exact = matches.findIndex((item) => item.id === keyword);
  const items =
    exact > 0
      ? [
          matches[exact],
          ...matches.slice(0, exact),
          ...matches.slice(exact + 1),
        ]
      : matches;
  const total = results.data?.total ?? items.length;
  const pages = Math.ceil(total / problemSearchPageSize);
  const active = items[cursor];
  useEffect(() => {
    if (active)
      list.current?.children[cursor]?.scrollIntoView({ block: "nearest" });
  }, [cursor, active, page, keyword]);

  function change(text: string) {
    setEntry(text);
    setPage(0);
    setCursor(0);
  }
  function move(next: number) {
    setPage(next);
    setCursor(0);
    input.current?.focus();
  }
  function choose(item: ProblemMatch) {
    onClose();
    onSelect(item);
  }

  return createPortal(
    <dialog
      ref={dialog}
      className="zoj-problem-search"
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(e) => {
        backdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdrop.current && e.target === e.currentTarget) onClose();
        backdrop.current = false;
      }}
    >
      <section>
        <header>
          <h2 id={id}>문제 찾기</h2>
          <button type="button" aria-label="닫기" onClick={onClose}>
            <X size={21} />
          </button>
        </header>
        <div className="zps-search">
          <Search size={20} aria-hidden="true" />
          <input
            type="text"
            role="combobox"
            ref={input}
            value={entry}
            aria-label="문제 번호 또는 제목"
            aria-autocomplete="list"
            aria-controls={id + "-list"}
            aria-expanded="true"
            aria-activedescendant={active ? id + "-" + cursor : undefined}
            placeholder={
              exactOnly ? "문제 번호 또는 정확한 제목" : "문제 번호 또는 제목"
            }
            autoComplete="off"
            enterKeyHint="search"
            maxLength={120}
            onChange={(e) => change(e.target.value)}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || composing || e.keyCode === 229)
                return;
              if (e.key === "Enter") {
                e.preventDefault();
                if (waiting) setKeyword(value);
                else if (active) choose(active);
              }
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                if (items.length)
                  setCursor(
                    (i) =>
                      (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) %
                      items.length,
                  );
              }
            }}
          />
          {entry && (
            <button
              type="button"
              aria-label="검색어 지우기"
              onClick={() => {
                change("");
                input.current?.focus();
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div className="zps-results">
          <div
            ref={list}
            id={id + "-list"}
            role="listbox"
            aria-label="문제 검색 결과"
            aria-busy={waiting || results.isFetching}
          >
            {items.map((item, index) => (
              <button
                key={item.id}
                type="button"
                id={id + "-" + index}
                role="option"
                tabIndex={-1}
                aria-selected={cursor === index}
                onClick={() => choose(item)}
              >
                <span>#{item.id}</span>
                <strong>{item.title}</strong>
                {item.id === selectedId ? (
                  <Check aria-label="현재 선택" size={17} />
                ) : (
                  <ArrowRight size={16} aria-hidden="true" />
                )}
              </button>
            ))}
          </div>
          {!items.length && (
            <div className="zps-message" role="status">
              {prompt ? (
                "문제 번호나 정확한 제목을 입력하세요."
              ) : waiting || results.isPending ? (
                "검색 중…"
              ) : results.isError ? (
                <>
                  문제를 불러오지 못했습니다.
                  <button type="button" onClick={() => void results.refetch()}>
                    다시 시도
                  </button>
                </>
              ) : (
                "검색 결과가 없습니다."
              )}
            </div>
          )}
        </div>
        <footer>
          <span role="status">
            {items.length > 0 && `총 ${total.toLocaleString("ko-KR")}문제`}
          </span>
          {items.length > 0 && pages > 1 && (
            <div>
              <button
                type="button"
                disabled={!page}
                onClick={() => move(page - 1)}
                aria-label="이전 페이지"
              >
                <ChevronLeft size={18} />
              </button>
              <span>
                {page + 1} / {pages}
              </span>
              <button
                type="button"
                disabled={page + 1 >= pages}
                onClick={() => move(page + 1)}
                aria-label="다음 페이지"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </footer>
      </section>
    </dialog>,
    document.body,
  );
}
