import { Icon } from "./icon";

export function AnnouncementBar({ text }: { text: string }) {
  return (
    <div className="announcement">
      <Icon name="sparkles" size={15} />
      <span>{text}</span>
    </div>
  );
}
