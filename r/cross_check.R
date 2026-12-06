# Independent R/deSolve integration of the batch model.
# This checks the Python RK4 trajectory, not the calibration objective.

suppressPackageStartupMessages(library(deSolve))

args <- commandArgs(trailingOnly = FALSE)
file_arg <- grep("^--file=", args, value = TRUE)
script_dir <- if (length(file_arg)) dirname(sub("^--file=", "", file_arg)) else getwd()
root <- normalizePath(file.path(script_dir, ".."), mustWork = TRUE)
if (!dir.exists(file.path(root, "data"))) {
  root <- normalizePath(".")
}

data <- read.delim(file.path(root, "data", "external", "elife_1mM.tsv"))
glucose_mw <- 180.156
acetate_mw <- 60.052

p <- c(
  mu_max = 0.91705946,
  ks = 0.10287902,
  y_xs = 0.44978963,
  ki_a = 8.63705041,
  n = 0.25555363,
  y_as = 0.64365073,
  qs_crit = 1.178741,
  qa_max = 0.75067615,
  ms = 0.02,
  kd = 0.01,
  ka = 0.5
)

model <- function(t, state, p) {
  X <- max(state[["X"]], 0)
  S <- max(state[["S"]], 0)
  A <- max(state[["A"]], 0)
  mu <- p[["mu_max"]] * S / (p[["ks"]] + S) / (1 + (A / p[["ki_a"]])^p[["n"]])
  qs <- mu / p[["y_xs"]] + p[["ms"]]
  qa_prod <- p[["y_as"]] * max(0, qs - p[["qs_crit"]])
  qa_cons <- p[["qa_max"]] * A / (p[["ka"]] + A) * (p[["ks"]] / (p[["ks"]] + S))
  list(c(
    dX = (mu - p[["kd"]]) * X,
    dS = -qs * X,
    dA = (qa_prod - qa_cons) * X
  ))
}

initial <- c(
  X = data$X[1],
  S = data$Glc[1] * glucose_mw / 1000,
  A = data$Ace[1] * acetate_mw / 1000
)
times <- data$time
out <- ode(y = initial, times = times, func = model, parms = p, method = "lsoda")
final <- tail(out, 1)
cat(sprintf("R final biomass: %.5f g/L\n", final[1, "X"]))
cat(sprintf("R final glucose: %.5f g/L\n", final[1, "S"]))
cat(sprintf("R final acetate: %.5f g/L\n", final[1, "A"]))

stopifnot(final[1, "X"] > 0.5, final[1, "X"] < 1.5)
stopifnot(final[1, "S"] >= 0, final[1, "S"] < 1.0)
cat("R cross-check passed.\n")
