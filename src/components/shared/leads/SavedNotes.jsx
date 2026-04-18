import { formatDate } from "@/lib/helpers";

export default function SavedNotes({ notes }) {

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Saved Notes</h3>
      {notes && notes.length > 0 ? (
        <div className="space-y-3 max-h-48 md:max-h-60 overflow-y-auto pr-2">
          {notes.map(note => (
            <div key={note.id} className="text-sm p-2 bg-gray-50 rounded-md border">
              <p className="text-gray-700 whitespace-pre-wrap">{note.noteText}</p>
              <p className="text-xs text-gray-400 mt-2">{formatDate(note.createdAt, 'short')}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-gray-500">No notes saved for this lead.</p>
      )}
    </div>
  );
}