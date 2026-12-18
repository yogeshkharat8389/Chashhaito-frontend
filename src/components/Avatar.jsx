export default function Avatar({ name = "?", photo, size = "" }) {
  return <div className={"avatar " + size}>{photo ? <img src={photo} alt={name} /> : name[0]}</div>;
}
