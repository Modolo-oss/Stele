import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Shield, Eye, Lock } from "lucide-react";

const HeroSection = () => {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden bg-grain">
      {/* Background gradient */}
      <div className="absolute inset-0 z-0 bg-gradient-to-br from-background via-secondary/30 to-background" />

      <div className="relative z-10 container mx-auto px-6 py-24">
        <div className="max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="mb-6"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-mono tracking-widest uppercase stele-border rounded-sm text-stele-gold">
              <span className="w-1.5 h-1.5 rounded-full bg-stele-verified animate-pulse-gold" />
              Human-Verified Truth Network
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="text-6xl md:text-8xl lg:text-9xl font-display font-bold tracking-tight leading-[0.9] mb-8"
          >
            <span className="text-gradient-gold">STELE</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-xl md:text-2xl font-display italic text-stele-inscription mb-6 max-w-2xl"
          >
            Immutable Inscriptions of Human Witness
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.45 }}
            className="text-base md:text-lg text-muted-foreground max-w-xl mb-12 leading-relaxed"
          >
            In the age of synthetic echoes, truth belongs to those who can prove they're real.
            STELE is a decentralized journalism platform where only verified humans can inscribe history.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 mb-20"
          >
            <Link
              to="/feed"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-primary text-primary-foreground font-body font-semibold text-sm tracking-wide uppercase hover:brightness-110 transition-all stele-glow rounded-sm"
            >
              <Eye className="w-4 h-4" />
              Read the Record
            </Link>
            <Link
              to="/publish"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 stele-border text-foreground font-body font-semibold text-sm tracking-wide uppercase hover:bg-secondary transition-all rounded-sm"
            >
              <Shield className="w-4 h-4" />
              Inscribe Truth
            </Link>
          </motion.div>

          {/* Pillars */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.75 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {[
              {
                icon: Shield,
                title: "Identity Sovereignty",
                desc: "World ID Orb verification ensures 1-Human-1-Voice. No bots. No sockpuppets.",
              },
              {
                icon: Lock,
                title: "Data Permanence",
                desc: "Content stored on Storacha (IPFS/Filecoin). Censorship-resistant. Immutable. Forever.",
              },
              {
                icon: Eye,
                title: "Witness Consensus",
                desc: "Verified humans vouch for truth. Reputation built on biological proof, not engagement.",
              },
            ].map((pillar, i) => (
              <div
                key={i}
                className="p-6 bg-card/50 stele-border rounded-sm backdrop-blur-sm"
              >
                <pillar.icon className="w-5 h-5 text-stele-gold mb-4" />
                <h3 className="font-display text-lg font-semibold mb-2 text-foreground">
                  {pillar.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {pillar.desc}
                </p>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
