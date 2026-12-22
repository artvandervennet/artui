import { Combobox } from '@/components/ui/react/combobox';

const contacts = [
  { id: 'u1', email: 'jane@example.com' },
  { id: 'u2', email: 'james@example.com' },
  { id: 'u3', email: 'jurgen@example.com' },
];

export function InviteField() {
  return (
    <Combobox label="Invite" name="invite" type="email" freeText filter>
      {contacts.map((contact) => (
        <Combobox.Option key={contact.id} value={contact.email}>
          {contact.email}
        </Combobox.Option>
      ))}
    </Combobox>
  );
}
