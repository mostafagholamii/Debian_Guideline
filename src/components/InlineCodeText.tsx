interface InlineCodeTextProps {
  text: string;
}

export function InlineCodeText({ text }: InlineCodeTextProps) {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);

  return (
    <>
      {tokens.map((token, idx) => {
        if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
          return (
            <code
              key={idx}
              className="font-mono text-[0.9em] px-1 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.09] text-[#18191B] dark:text-[#F4F4F2]"
            >
              {token.slice(1, -1)}
            </code>
          );
        }
        if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
          return (
            <strong key={idx} className="font-semibold text-[#18191B] dark:text-[#EDEDEF]">
              {token.slice(2, -2)}
            </strong>
          );
        }
        return <span key={idx}>{token}</span>;
      })}
    </>
  );
}
