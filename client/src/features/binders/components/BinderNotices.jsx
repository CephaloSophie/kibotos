/** Où se trouve la carte cherchée, ou pourquoi on ne l'a pas trouvée. */
export function BinderNotices({ notice, found }) {
  return (
    <>
      {notice && (
        <p className="rounded-xl border border-volt-400/35 bg-volt-400/10 px-3 py-2 text-[0.82rem] text-accent">
          {notice}
        </p>
      )}
      {found && (
        <p className="rounded-xl border border-mint-500/35 bg-mint-500/10 px-3 py-2 text-[0.82rem] text-mint">
          {found.number} se trouve page {found.page}, pochette {found.slot}.
        </p>
      )}
    </>
  );
}
