import Link from "next/link";

// A plain GET form: the filters go into the URL (/doctors?name=...), so no client JavaScript is needed.
export default function DoctorSearchForm({ specialisations, values }) {
  return (
    <form action="/doctors" method="get" className="search-form">
      <div className="field">
        <label htmlFor="name">Doctor name</label>
        <input id="name" name="name" defaultValue={values.name} />
      </div>
      <div className="field">
        <label htmlFor="specialisation">Specialisation</label>
        <select id="specialisation" name="specialisation" defaultValue={values.specialisation}>
          <option value="">All</option>
          {specialisations.map((s) => (
            <option key={s.id} value={s.name}>{s.name}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="date">Date</label>
        <input id="date" name="date" type="date" defaultValue={values.date} />
      </div>
      <div className="field">
        <label htmlFor="type">Session type</label>
        <select id="type" name="type" defaultValue={values.type}>
          <option value="">All</option>
          <option value="PHYSICAL">Physical</option>
          <option value="ONLINE">Online</option>
        </select>
      </div>
      <button type="submit">Search</button>
      <Link href="/doctors">Clear</Link>
    </form>
  );
}
