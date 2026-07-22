export function NotepadShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-[#ececec] sm:py-2">
      <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col px-0 sm:px-3">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-0 bg-white sm:border sm:border-neutral-200 sm:shadow-sm">
          {children}
        </div>
      </div>
    </div>
  );
}
