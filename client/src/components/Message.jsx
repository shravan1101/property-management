// The design's block for empty, error and "you can't do that" states.
export default function Message({ icon: Icon, mark, title, level: Heading = 'h2', error, action, children }) {
  return (
    <div className={`message${error ? ' is-error' : ''}`}>
      {Icon && <Icon className="icon" />}
      {mark}
      <div>
        <Heading>{title}</Heading>
        <p>{children}</p>
      </div>
      {action}
    </div>
  );
}
