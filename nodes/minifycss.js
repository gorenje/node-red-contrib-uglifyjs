module.exports = function(RED) {
  let CleanCSS = require('clean-css');

  function CoreMinifyCSSFunctionality(config) {
    RED.nodes.createNode(this,config);

    var node = this;
    var cfg = config;

    node.on('close', function() {
      node.status({});
    });

    /* msg handler, in this case pass the message on unchanged */
    node.on("input", function(msg, send, done) {
      RED.util.evaluateNodeProperty(cfg.property || 'payload', cfg.propertyType || 'msg', node, msg, (err, content) => {
        if (err || content === undefined)  {
          msg.error = err || "property content was undefined"
          node.error("Failed finding property", msg)
          return;
        }

        RED.util.evaluateNodeProperty(cfg.config, cfg.configType, node, msg, (err, uggCfg) => {
          if (err || uggCfg === undefined) {
            msg.error = err || "configuration was undefined"
            node.error("Failed finding configuration", msg)
            return;
          }

          let result = new CleanCSS(uggCfg).minify(content);

          if (result === undefined) {
            msg.error = "result was undefined, nothing else is known"
            node.error("minifiyCSS error occurred", msg)
            return
          }

          if ((result.errors || []).length > 0) {
            msg.error = result.errors
            node.error("ugly error occurred", msg)
            return
          } 
          
          result = result.styles

          if (cfg.propertyType === 'flow' || cfg.propertyType === 'global') {
            node.context()[cfg.propertyType].set(cfg.property, result, () => {
              send(msg);
              done();
            })
            return;
          } else {
            RED.util.setMessageProperty(msg, cfg.property || 'payload', result, true);
          }

          send(msg);
          done();
        })
      })
    });
  }

  RED.nodes.registerType("MinifyCSS", CoreMinifyCSSFunctionality);

}
