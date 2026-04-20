import StaffIdentityBanner from "../_components/StaffIdentityBanner";
import SendCommunicationForm from "../_components/SendCommunicationForm";

export default function CommunicationsSendPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">إرسال تواصل</h2>
        <p className="text-slate-600">اختر المستلمين والقنوات؛ يُنسب كل إرسال للموظف الحالي.</p>
      </div>
      <StaffIdentityBanner />
      <SendCommunicationForm />
    </div>
  );
}
