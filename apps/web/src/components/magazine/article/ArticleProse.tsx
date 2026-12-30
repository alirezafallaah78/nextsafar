export default function ArticleProse({ html }: { html: string }) {
  return (
    <div
      className="text-sm leading-8 text-text md:text-[15px]
        [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:scroll-mt-28 [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-text-strong
        [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:scroll-mt-28 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-text-strong
        [&_p]:mb-4 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pr-6 [&_ol]:list-decimal [&_ol]:pr-6
        [&_a]:text-primary [&_a]:underline [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-lg
        [&_blockquote]:rounded-e-lg [&_blockquote]:border-s-4 [&_blockquote]:border-primary [&_blockquote]:bg-primary-lightest/40 [&_blockquote]:py-3 [&_blockquote]:pe-3 [&_blockquote]:ps-4 [&_blockquote]:text-text-muted
        [&_table]:w-full [&_table]:text-xs [&_td]:border [&_td]:border-border [&_td]:p-2 [&_th]:border [&_th]:border-border [&_th]:bg-bg-sec [&_th]:p-2"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
