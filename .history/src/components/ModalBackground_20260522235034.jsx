export const ModalBackground = ({ imageUrl }) => (
  <div className="absolute inset-0 z-[-1] overflow-hidden pointer-events-none">
    <img
      src={imageUrl}
      alt="glow"
      className="h-full w-full object-cover scale-[1.5] blur-[100px] saturate-[200%] opacity-40"
    />
  </div>
);
