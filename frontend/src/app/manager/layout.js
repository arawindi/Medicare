import ManagerNav from "@/components/ManagerNav";

export default function ManagerLayout({ children }) {
  return (
    <>
      <ManagerNav />
      {children}
    </>
  );
}