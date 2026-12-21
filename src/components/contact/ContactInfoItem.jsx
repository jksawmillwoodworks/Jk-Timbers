import './ContactInfoItem.css';

function ContactInfoItem({ icon: Icon, label, href }) {
  return (
    <div className="contact-info-item">
      <span className="contact-info-item__icon">
        <Icon size={16} strokeWidth={1.75} />
      </span>
      {href ? <a href={href}>{label}</a> : <span>{label}</span>}
    </div>
  );
}

export default ContactInfoItem;
