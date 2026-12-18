/**
 * Vercel Web Analytics Initialization
 * 
 * This script initializes Vercel Analytics for the CyberCritters website.
 * For vanilla HTML/JS projects, this uses the standalone script injection approach
 * that dynamically loads the analytics script and begins tracking page views 
 * and interactions once deployed to Vercel.
 * 
 * This will work automatically when deployed to Vercel - no dashboard config needed.
 */

(function() {
  // Initialize the analytics queue
  window.va = window.va || function () { 
    (window.vaq = window.vaq || []).push(arguments); 
  };
  
  // Dynamically inject the Vercel analytics script
  var script = document.createElement('script');
  script.defer = true;
  script.src = '/_vercel/insights/script.js';
  document.head.appendChild(script);
})();
