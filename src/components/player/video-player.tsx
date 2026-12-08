export function VideoPlayer({ url, title }: { url: string; title: string }) {
  return (
    <div className="player">
      {url ? (
        <iframe
          key={url}
          src={url}
          title={title}
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
        />
      ) : (
        <div className="notice">
          <h2>Chưa có link phát phù hợp</h2>
          <p>Hãy thử server hoặc tập phim khác.</p>
        </div>
      )}
    </div>
  );
}
